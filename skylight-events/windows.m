// Lists, focuses and photographs other apps' windows for the Option+Tab switcher.
// Reads one command per line on stdin and answers with one JSON object per line on stdout:
//   list                  {"list":[{pid,name,icon?,windows:[{id,title,x,y,width,height,...}]}]}  most recent app first
//   focus <pid> <window>  brings the window forward; window 0 just activates the app
//   shoot <window>...     {"shot":id,"image":"data:..."} for each window that can be photographed
//   release               {"released":true} once Option is no longer held
//   mouse <x y w h>       sends clicks in that area here as {"mouse":type,x,y}; without an area, stops (see "Mouse")
//   groups 1,2,3 4,5      the windows in each Space, which always appear together
//   arrange X,Y,W,H 1,x,y,w,h ...   moves and resizes windows, inside the area X,Y,W,H
//   hide <on|off>         whether to cover everything behind the focused window (see "Backdrop"). Never with Stage Manager on
//   stage                 does that now, for the window that is focused now
//   pictures              asks the person for Screen Recording
// Needs Accessibility. Without Screen Recording there are no pictures and no titles.
#import <Cocoa/Cocoa.h>
#include <dlfcn.h>

extern AXError _AXUIElementGetWindow(AXUIElementRef, uint32_t *);
extern AXUIElementRef _AXUIElementCreateWithRemoteToken(CFDataRef);

static int (*SLSMainConnectionID)(void);
static CFArrayRef (*SLSCopySpacesForWindows)(int, int, CFArrayRef);
static int (*SLSSpaceGetType)(int, uint64_t);
static CFArrayRef (*SLSHWCaptureWindowList)(int, uint32_t *, int, uint32_t);
static CGError (*SLSGetWindowOwner)(int, uint32_t, int *);
static CGError (*SLSGetConnectionPSN)(int, ProcessSerialNumber *);
static CGError (*_SLPSSetFrontProcessWithOptions)(ProcessSerialNumber *, uint32_t, uint32_t);
static CGError (*_SLPSGetFrontProcess)(ProcessSerialNumber *);
static CGError (*SLSGetConnectionIDForPSN)(int, ProcessSerialNumber *, int *);
static CGError (*SLSConnectionGetPID)(int, pid_t *);
static CGError (*SLPSPostEventRecordTo)(ProcessSerialNumber *, uint8_t *);
static CFArrayRef (*_LSCopyApplicationArrayInFrontToBackOrder)(int);
static CFTypeRef (*_LSCopyApplicationInformationItem)(int, CFTypeRef, CFStringRef);

static NSMutableDictionary<NSNumber *, id> *elements;   // window id -> accessibility element
static NSMutableSet<NSNumber *> *fullscreen;            // windows Accessibility won't show, but that fill their own Space
static NSMutableSet<NSNumber *> *searched;              // window ids already looked up the slow way
static NSMutableSet<NSNumber *> *iconsSent;
static NSArray<NSRunningApplication *> *apps;           // from the latest list

static void answer(NSDictionary *d) {
    NSMutableData *line = [[NSJSONSerialization dataWithJSONObject:d options:0 error:nil] mutableCopy];
    [line appendBytes:"\n" length:1];
    flockfile(stdout);      // pictures are answered from another thread
    fwrite(line.bytes, 1, line.length, stdout);
    fflush(stdout);
    funlockfile(stdout);
}

static id attribute(id element, NSString *name) {
    CFTypeRef value = NULL;
    AXUIElementCopyAttributeValue((__bridge AXUIElementRef)element, (__bridge CFStringRef)name, &value);
    return CFBridgingRelease(value);
}

static BOOL remember(id element) {
    uint32_t wid = 0;
    if (_AXUIElementGetWindow((__bridge AXUIElementRef)element, &wid) || !wid) return NO;
    NSString *subrole = attribute(element, NSAccessibilitySubroleAttribute);
    if (![@[NSAccessibilityStandardWindowSubrole, NSAccessibilityDialogSubrole] containsObject:subrole ?: @""]) return NO;
    elements[@(wid)] = element;
    return YES;
}

// Accessibility only lists windows on the visible Space. For the rest, guess element ids until every
// wanted window turns up. Each window is searched for once, because this can take a while.
static void search(pid_t pid, NSMutableSet<NSNumber *> *wanted) {
    [searched unionSet:wanted];
    NSDate *end = [NSDate dateWithTimeIntervalSinceNow:0.15];
    for (uint64_t i = 0; i < 2000 && wanted.count && end.timeIntervalSinceNow > 0; i++) {
        uint8_t token[20] = {0};
        uint32_t magic = 0x636f636f;
        memcpy(token, &pid, 4);
        memcpy(token + 8, &magic, 4);
        memcpy(token + 12, &i, 8);
        id e = CFBridgingRelease(_AXUIElementCreateWithRemoteToken((__bridge CFDataRef)[NSData dataWithBytes:token length:20]));
        uint32_t wid = 0;
        if (!e || _AXUIElementGetWindow((__bridge AXUIElementRef)e, &wid) || ![wanted containsObject:@(wid)]) continue;
        if (remember(e)) [wanted removeObject:@(wid)];
    }
}

static NSArray<NSRunningApplication *> *recent_apps(void) {
    NSMutableArray *regular = [NSMutableArray array];
    for (NSRunningApplication *a in NSWorkspace.sharedWorkspace.runningApplications)
        if (a.activationPolicy == NSApplicationActivationPolicyRegular) [regular addObject:a];
    NSArray *order = CFBridgingRelease(_LSCopyApplicationArrayInFrontToBackOrder(-2));
    NSMutableDictionary *rank = [NSMutableDictionary dictionary];
    for (id asn in order) {
        NSNumber *pid = CFBridgingRelease(_LSCopyApplicationInformationItem(-2, (__bridge CFTypeRef)asn, CFSTR("pid")));
        if (pid) rank[pid] = @(rank.count);
    }
    return [regular sortedArrayWithOptions:NSSortStable usingComparator:^(NSRunningApplication *a, NSRunningApplication *b) {
        return [rank[@(a.processIdentifier)] ?: @9999 compare:rank[@(b.processIdentifier)] ?: @9999];
    }];
}

static NSString *data_url(CGImageRef image, NSBitmapImageFileType type) {
    NSBitmapImageRep *rep = [[NSBitmapImageRep alloc] initWithCGImage:image];
    NSData *data = [rep representationUsingType:type properties:@{ NSImageCompressionFactor: @0.8 }];
    return [NSString stringWithFormat:@"data:image/%@;base64,%@",
        type == NSBitmapImageFileTypePNG ? @"png" : @"jpeg", [data base64EncodedStringWithOptions:0]];
}

static CGImageRef scaled(CGImageRef image, CGFloat maxWidth, CGFloat maxHeight) CF_RETURNS_RETAINED {
    CGFloat w = CGImageGetWidth(image), h = CGImageGetHeight(image);
    CGFloat k = MIN(1, MIN(maxWidth / w, maxHeight / h));
    CGColorSpaceRef rgb = CGColorSpaceCreateWithName(kCGColorSpaceSRGB);
    CGContextRef c = CGBitmapContextCreate(NULL, MAX(1, w * k), MAX(1, h * k), 8, 0, rgb, (CGBitmapInfo)kCGImageAlphaPremultipliedLast);
    CGContextSetInterpolationQuality(c, kCGInterpolationHigh);
    CGContextDrawImage(c, CGRectMake(0, 0, CGBitmapContextGetWidth(c), CGBitmapContextGetHeight(c)), image);
    CGImageRef out = CGBitmapContextCreateImage(c);
    CGContextRelease(c);
    CGColorSpaceRelease(rgb);
    return out;
}

static NSString *icon(NSRunningApplication *app) {
    CGRect r = CGRectMake(0, 0, 128, 128);
    CGImageRef full = [app.icon CGImageForProposedRect:&r context:nil hints:nil];
    if (!full) return nil;
    CGImageRef small = scaled(full, 128, 128);
    NSString *url = data_url(small, NSBitmapImageFileTypePNG);
    CGImageRelease(small);
    return url;
}

static CGSize real_size(id element) {
    CGSize size = CGSizeZero;
    id value = attribute(element, NSAccessibilitySizeAttribute);
    if (value) AXValueGetValue((__bridge AXValueRef)value, kAXValueTypeCGSize, &size);
    return size;
}

static void list(void) {
    int cid = SLSMainConnectionID();
    // Only the list of windows on screen is in order, front to back. The others go after those.
    NSMutableArray *infos = [CFBridgingRelease(CGWindowListCopyWindowInfo(kCGWindowListOptionOnScreenOnly | kCGWindowListExcludeDesktopElements, kCGNullWindowID)) mutableCopy];
    NSSet *showing = [NSSet setWithArray:[infos valueForKey:(id)kCGWindowNumber]];
    for (NSDictionary *w in CFBridgingRelease(CGWindowListCopyWindowInfo(kCGWindowListOptionAll | kCGWindowListExcludeDesktopElements, kCGNullWindowID)))
        if (![showing containsObject:w[(id)kCGWindowNumber]]) [infos addObject:w];
    NSMutableDictionary<NSNumber *, NSMutableArray *> *byPid = [NSMutableDictionary dictionary];
    for (NSDictionary *w in infos) {
        if ([w[(id)kCGWindowLayer] intValue] || [w[(id)kCGWindowAlpha] doubleValue] == 0) continue;
        NSNumber *pid = w[(id)kCGWindowOwnerPID];
        if (!byPid[pid]) byPid[pid] = [NSMutableArray array];
        [byPid[pid] addObject:w];
    }

    NSMutableArray *result = [NSMutableArray array];
    apps = recent_apps();
    for (NSRunningApplication *app in apps) {
        pid_t pid = app.processIdentifier;
        id axApp = CFBridgingRelease(AXUIElementCreateApplication(pid));
        AXUIElementSetMessagingTimeout((__bridge AXUIElementRef)axApp, 0.1);   // a hung app must not hold up the list
        for (id e in attribute(axApp, NSAccessibilityWindowsAttribute)) remember(e);

        NSMutableSet *unknown = [NSMutableSet set];
        for (NSDictionary *w in byPid[@(pid)]) {
            NSNumber *wid = w[(id)kCGWindowNumber];
            if (elements[wid] || [searched containsObject:wid]) continue;
            NSArray *spaces = CFBridgingRelease(SLSCopySpacesForWindows(cid, 7, (__bridge CFArrayRef)@[wid]));
            if (!spaces.count) continue;
            [unknown addObject:wid];
            // Type 4 is a fullscreen Space. The height test skips the hidden title bar strips found there.
            if (SLSSpaceGetType(cid, [spaces[0] unsignedLongLongValue]) == 4
                && [w[(id)kCGWindowBounds][@"Height"] doubleValue] > 100) [fullscreen addObject:wid];
        }
        if (unknown.count) search(pid, unknown);

        NSMutableArray *windows = [NSMutableArray array];
        for (NSDictionary *w in byPid[@(pid)]) {
            NSNumber *wid = w[(id)kCGWindowNumber];
            if (!elements[wid] && ![fullscreen containsObject:wid]) continue;
            CGRect bounds;
            CGRectMakeWithDictionaryRepresentation((__bridge CFDictionaryRef)w[(id)kCGWindowBounds], &bounds);
            // Stage Manager shrinks the windows it parks at the side; Accessibility still knows their real size.
            CGSize real = elements[wid] ? real_size(elements[wid]) : CGSizeZero;
            BOOL parked = bounds.size.width < real.width * 0.7;
            if (!real.width) real = bounds.size;
            NSArray *spaces = CFBridgingRelease(SLSCopySpacesForWindows(cid, 7, (__bridge CFArrayRef)@[wid]));
            BOOL full = spaces.count && SLSSpaceGetType(cid, [spaces[0] unsignedLongLongValue]) == 4;
            [windows addObject:@{ @"id": wid, @"title": w[(id)kCGWindowName] ?: @"", @"parked": @(parked), @"fullscreen": @(full),
                @"x": @(bounds.origin.x), @"y": @(bounds.origin.y), @"width": @(real.width), @"height": @(real.height), @"onScreen": w[(id)kCGWindowIsOnscreen] ?: @NO }];
        }
        NSMutableDictionary *entry = [@{ @"pid": @(pid), @"name": app.localizedName ?: @"", @"windows": windows } mutableCopy];
        if (![iconsSent containsObject:@(pid)] && (entry[@"icon"] = icon(app))) [iconsSent addObject:@(pid)];
        [result addObject:entry];
    }
    answer(@{ @"list": result });
}

// Backdrop: Stage Manager's one-window-at-a-time view, for when Stage Manager is off.
// A picture of the wallpaper sits directly behind the focused window, or behind its whole Space, and covers every other window.
// Nothing is moved, hidden or minimised, so when this process ends the desktop is as it was.

@interface Backdrop : NSPanel
@end

static Backdrop *backdrop;
static uint32_t staged;         // the focused window the backdrop was placed for
static uint32_t gathered;       // the focused window whose Space was last brought together
static int tries;
static NSArray<NSArray<NSNumber *> *> *groups;
static BOOL focusing;           // hide everything behind the window in use: see "hide"
static BOOL revealed;           // the person clicked the backdrop to see everything again

@implementation Backdrop
- (BOOL)canBecomeKeyWindow { return NO; }
- (void)mouseDown:(NSEvent *)event {
    revealed = YES;             // until another window is focused
    [self orderOut:nil];
}
@end

static void make_backdrop(void) {
    backdrop = [[Backdrop alloc] initWithContentRect:NSScreen.mainScreen.frame
        styleMask:NSWindowStyleMaskBorderless | NSWindowStyleMaskNonactivatingPanel
        backing:NSBackingStoreBuffered defer:NO];
    backdrop.level = NSNormalWindowLevel;
    backdrop.hidesOnDeactivate = NO;
    backdrop.hasShadow = NO;
    backdrop.animationBehavior = NSWindowAnimationBehaviorNone;
    backdrop.backgroundColor = NSColor.blackColor;
    backdrop.contentView.wantsLayer = YES;
    // Stationary: see "Exposé".
    backdrop.collectionBehavior = NSWindowCollectionBehaviorCanJoinAllSpaces | NSWindowCollectionBehaviorStationary
        | NSWindowCollectionBehaviorIgnoresCycle | NSWindowCollectionBehaviorFullScreenNone;
}

static BOOL stage_manager_on(void) {
    CFStringRef domain = CFSTR("com.apple.WindowManager");
    CFPreferencesAppSynchronize(domain);
    return CFPreferencesGetAppBooleanValue(CFSTR("GloballyEnabled"), domain, NULL);
}

static void show_wallpaper(NSArray *onScreen, CGRect display) {
    for (NSDictionary *w in onScreen) {
        CGRect r;
        CGRectMakeWithDictionaryRepresentation((__bridge CFDictionaryRef)w[(id)kCGWindowBounds], &r);
        if (![w[(id)kCGWindowName] hasPrefix:@"Wallpaper"] || !CGRectEqualToRect(r, display)) continue;
        uint32_t wid = [w[(id)kCGWindowNumber] unsignedIntValue];
        NSArray *images = CFBridgingRelease(SLSHWCaptureWindowList(SLSMainConnectionID(), &wid, 1, 1 << 11 | 1 << 8));
        if (images.count) backdrop.contentView.layer.contents = images[0];
        return;
    }
}

static NSArray<NSNumber *> *together(uint32_t wid) {
    for (NSArray *g in groups) if ([g containsObject:@(wid)]) return g;
    return @[@(wid)];
}

static void raise_window(NSNumber *wid) {
    if (elements[wid]) AXUIElementPerformAction((__bridge AXUIElementRef)elements[wid], kAXRaiseAction);
}

static BOOL is_normal(NSDictionary *w) {
    return ![w[(__bridge NSString *)kCGWindowLayer] intValue] && [w[(__bridge NSString *)kCGWindowAlpha] doubleValue] > 0;
}

static BOOL is_on_top(uint32_t wid) {
    for (NSDictionary *w in CFBridgingRelease(CGWindowListCopyWindowInfo(kCGWindowListOptionOnScreenOnly, kCGNullWindowID)))
        if (is_normal(w)) return [w[(__bridge NSString *)kCGWindowNumber] unsignedIntValue] == wid;
    return NO;
}

// Focuses a window and its app. False if WindowServer doesn't know the window.
static BOOL bring_to_front(uint32_t wid) {
    int cid = SLSMainConnectionID(), owner;
    ProcessSerialNumber psn;
    if (SLSGetWindowOwner(cid, wid, &owner) || SLSGetConnectionPSN(owner, &psn)) return NO;
    _SLPSSetFrontProcessWithOptions(&psn, wid, 0x200);      // 0x200: the person asked for this
    // A synthetic click-down and click-up record makes this window, not just its app, the key one.
    uint8_t record[0xf8] = {0};
    record[0x04] = 0xf8;
    record[0x3a] = 0x10;
    memcpy(record + 0x3c, &wid, 4);
    memset(record + 0x20, 0xff, 0x10);
    record[0x08] = 1; SLPSPostEventRecordTo(&psn, record);
    record[0x08] = 2; SLPSPostEventRecordTo(&psn, record);
    raise_window(@(wid));
    return YES;
}

// Focuses a window, with the rest of its Space right behind it. Raising the others isn't enough: that can leave one
// behind the app that was in front before. So each has its turn in front, unless they are all together already.
static BOOL gather(uint32_t wid) {
    NSArray *members = together(wid);
    NSMutableSet *showing = [NSMutableSet set];     // never one on another desktop: that would switch desktops
    BOOL others = NO, scattered = NO;
    for (NSDictionary *w in CFBridgingRelease(CGWindowListCopyWindowInfo(kCGWindowListOptionOnScreenOnly, kCGNullWindowID))) {
        NSNumber *id = w[(__bridge NSString *)kCGWindowNumber];
        if (!is_normal(w)) continue;
        if (![members containsObject:id]) others = YES;
        else if (id.unsignedIntValue != wid) { scattered = scattered || others; [showing addObject:id]; }
    }
    if (scattered) for (NSNumber *m in members.reverseObjectEnumerator) if ([showing containsObject:m]) {
        bring_to_front(m.unsignedIntValue);
        for (int i = 0; i < 25 && !is_on_top(m.unsignedIntValue); i++) usleep(4000);    // the app does it when it gets to it
    }
    gathered = wid;
    tries = 0;
    return bring_to_front(wid);
}

static void put_backdrop_behind(uint32_t wid) {
    int cid = SLSMainConnectionID();
    if (!focusing || stage_manager_on()) { [backdrop orderOut:nil]; staged = 0; return; }
    NSArray *spaces = CFBridgingRelease(SLSCopySpacesForWindows(cid, 7, (__bridge CFArrayRef)@[@(wid)]));
    if (!spaces.count || SLSSpaceGetType(cid, [spaces[0] unsignedLongLongValue]) == 4) return;     // fullscreen already

    // Front to back: find the Space's windows, and any other window showing among them or above the backdrop.
    NSArray *onScreen = CFBridgingRelease(CGWindowListCopyWindowInfo(kCGWindowListOptionOnScreenOnly, kCGNullWindowID));
    NSArray<NSNumber *> *members = together(wid);
    NSMutableSet *showing = [NSMutableSet set];
    NSDictionary *window = nil;
    NSNumber *highest = nil, *lowest = nil;
    BOOL inPlace = NO, above = NO, others = NO, scattered = NO;
    for (NSDictionary *w in onScreen) {
        NSNumber *id = w[(__bridge NSString *)kCGWindowNumber];
        if (id.unsignedIntValue == wid) window = w;
        if (id.integerValue == backdrop.windowNumber) { inPlace = lowest && !others; continue; }
        if (!is_normal(w)) continue;
        if (![members containsObject:id]) { if (lowest) others = YES; else above = YES; continue; }
        scattered = scattered || others;
        inPlace = NO;       // until the backdrop turns up below this one
        highest = highest ?: id;
        lowest = id;
        [showing addObject:id];
    }
    // Not on screen yet: a later event will catch it. Not a normal window: a menu bar pop-up, or the Finder desktop.
    if (!window || [window[(id)kCGWindowLayer] intValue]) return;
    staged = wid;
    revealed = NO;

    // Switched to some other way than Option+Tab: gather its Space, once it has come up from under the last app. After
    // that, only keep the focused window on top: some apps, such as Arc, come up over it a moment late. After ten
    // tries, don't fight whatever is in the way.
    BOOL arrived = gathered != wid && !above;
    if (arrived) { gathered = wid; tries = 0; }
    if (arrived && scattered) gather(wid);
    else if (highest.unsignedIntValue != wid && tries++ < 10) raise_window(@(wid));
    if (scattered) for (NSNumber *m in members) if (m.unsignedIntValue != wid && [showing containsObject:m]) lowest = m;

    CGRect bounds;
    CGRectMakeWithDictionaryRepresentation((__bridge CFDictionaryRef)window[(id)kCGWindowBounds], &bounds);
    CGPoint centre = CGPointMake(CGRectGetMidX(bounds), CGRectGetMidY(bounds));
    CGFloat primaryHeight = NSScreen.screens[0].frame.size.height;      // AppKit counts from the bottom, WindowServer from the top
    NSScreen *screen = NSScreen.mainScreen;
    for (NSScreen *s in NSScreen.screens)
        if (NSPointInRect(NSMakePoint(centre.x, primaryHeight - centre.y), s.frame)) screen = s;
    NSRect f = screen.frame;
    if (inPlace && NSEqualRects(backdrop.frame, f)) return;

    [backdrop setFrame:f display:NO];
    show_wallpaper(onScreen, CGRectMake(f.origin.x, primaryHeight - NSMaxY(f), f.size.width, f.size.height));
    [backdrop orderWindow:NSWindowBelow relativeTo:lowest.integerValue];
}

// Exposé: App Exposé, Mission Control and Show Desktop. They would shrink the backdrop along with the windows, as if the
// desktop itself went away. So it keeps still, and only steps aside: under all of the app's windows in App Exposé, and
// out of sight in the other two. The Dock runs them, and shows it by the windows it puts up: layer 18 for App Exposé and
// Show Desktop, layer 17 for the icons in Mission Control. It also says so itself, but only once the windows have moved.

static void stage(void);
static BOOL aside;
static BOOL everything;         // the Dock said it is Mission Control or Show Desktop

static void fade(CGFloat alpha) {
    static CGFloat target = 1;
    if (alpha == target) return;
    target = alpha;
    [NSAnimationContext runAnimationGroup:^(NSAnimationContext *c) { c.duration = .15; backdrop.animator.alphaValue = alpha; }];
}

static void dock_said(AXObserverRef observer, AXUIElementRef dock, CFStringRef what, void *info) {
    everything = !CFEqual(what, CFSTR("AXExposeExit"));
    for (NSNumber *ms in @[@0, @30, @150])      // its windows go a moment later
        dispatch_after(dispatch_time(DISPATCH_TIME_NOW, ms.intValue * NSEC_PER_MSEC), dispatch_get_main_queue(), ^{ stage(); });
}

static pid_t watch_dock(void) {
    static pid_t watched;
    static AXObserverRef observer;
    pid_t pid = [NSRunningApplication runningApplicationsWithBundleIdentifier:@"com.apple.dock"].firstObject.processIdentifier;
    if (!pid || pid == watched) return pid;
    watched = pid;              // the first time, and whenever the Dock restarts
    everything = NO;
    if (observer) CFRelease(observer);
    observer = NULL;
    if (AXObserverCreate(pid, dock_said, &observer)) return pid;
    id dock = CFBridgingRelease(AXUIElementCreateApplication(pid));
    for (NSString *what in @[@"AXExposeShowAllWindows", @"AXExposeShowDesktop", @"AXExposeExit"])
        AXObserverAddNotification(observer, (__bridge AXUIElementRef)dock, (__bridge CFStringRef)what, NULL);
    CFRunLoopAddSource(CFRunLoopGetMain(), AXObserverGetRunLoopSource(observer), kCFRunLoopCommonModes);
    return pid;
}

static BOOL step_aside(void) {
    pid_t dock = watch_dock(), app = 0;
    BOOL open = everything, all = everything;
    NSNumber *lowest = nil, *last = nil, *above = nil;      // the app's lowest window, and the one the backdrop is under now
    for (NSDictionary *w in CFBridgingRelease(CGWindowListCopyWindowInfo(kCGWindowListOptionOnScreenOnly, kCGNullWindowID))) {
        pid_t owner = [w[(id)kCGWindowOwnerPID] intValue];
        int layer = [w[(id)kCGWindowLayer] intValue];
        if (owner == dock && (layer == 17 || layer == 18)) { open = YES; all = all || layer == 17; }
        NSNumber *id = w[(__bridge NSString *)kCGWindowNumber];
        if (id.integerValue == backdrop.windowNumber) { above = last; continue; }
        if (!is_normal(w)) continue;
        last = id;
        app = app ?: owner;
        if (owner == app) lowest = id;
    }
    if (open && backdrop.visible) {
        if (all) fade(0);
        else if (lowest && ![above isEqual:lowest]) [backdrop orderWindow:NSWindowBelow relativeTo:lowest.integerValue];
    } else if (!open) fade(1);
    if (open != aside) backdrop.ignoresMouseEvents = aside = open;      // even out of sight, it would take the clicks
    return open;
}

static void stage(void) {
    if (step_aside()) return;
    ProcessSerialNumber psn;
    int owner, stagedOwner;
    pid_t pid;
    if (_SLPSGetFrontProcess(&psn) || SLSGetConnectionIDForPSN(SLSMainConnectionID(), &psn, &owner)
        || SLSConnectionGetPID(owner, &pid)) return;
    id app = CFBridgingRelease(AXUIElementCreateApplication(pid));
    AXUIElementSetMessagingTimeout((__bridge AXUIElementRef)app, 0.1);
    id window = attribute(app, NSAccessibilityFocusedWindowAttribute);
    uint32_t wid = 0;
    if (!window || _AXUIElementGetWindow((__bridge AXUIElementRef)window, &wid) || !wid) return;
    if (revealed && wid == staged) return;
    // A dialog leaves the backdrop alone, so the window it belongs to stays visible.
    if (![attribute(window, NSAccessibilitySubroleAttribute) isEqual:NSAccessibilityStandardWindowSubrole])
        for (NSNumber *m in together(staged))
            if (!SLSGetWindowOwner(SLSMainConnectionID(), m.unsignedIntValue, &stagedOwner) && stagedOwner == owner) return;
    put_backdrop_behind(wid);
}

static void focus(pid_t pid, uint32_t wid) {
    // Looking an app up by pid now and then fails for an app that is running (about 1 time in 10), which
    // would drop the switch. So use the app from the list, and ask WindowServer who owns the window.
    NSRunningApplication *app = nil;
    for (NSRunningApplication *a in apps) if (a.processIdentifier == pid) app = a;
    if (app.hidden) [app unhide];
    for (NSNumber *m in together(wid)) {        // bring back any of its Space that is hidden or minimised
        pid_t p;
        if (!elements[m] || AXUIElementGetPid((__bridge AXUIElementRef)elements[m], &p)) continue;
        for (NSRunningApplication *a in apps) if (a.processIdentifier == p && a.hidden) [a unhide];
        if ([attribute(elements[m], NSAccessibilityMinimizedAttribute) boolValue])
            AXUIElementSetAttributeValue((__bridge AXUIElementRef)elements[m], kAXMinimizedAttribute, kCFBooleanFalse);
    }
    if (!wid || !gather(wid)) [app activateWithOptions:0];
}

static CGRect numbers(NSString *word, uint32_t *wid) {
    NSArray<NSString *> *n = [word componentsSeparatedByString:@","];
    if (wid) { *wid = n[0].intValue; n = [n subarrayWithRange:NSMakeRange(1, n.count - 1)]; }
    return n.count == 4 ? CGRectMake(n[0].doubleValue, n[1].doubleValue, n[2].doubleValue, n[3].doubleValue) : CGRectNull;
}

static void place(id element, CGPoint p) {
    id value = CFBridgingRelease(AXValueCreate(kAXValueCGPointType, &p));
    AXUIElementSetAttributeValue((__bridge AXUIElementRef)element, kAXPositionAttribute, (__bridge CFTypeRef)value);
}

static void resize(id element, CGSize s) {
    id value = CFBridgingRelease(AXValueCreate(kAXValueCGSizeType, &s));
    AXUIElementSetAttributeValue((__bridge AXUIElementRef)element, kAXSizeAttribute, (__bridge CFTypeRef)value);
}

static void arrange(NSArray<NSString *> *words) {
    CGRect inside = numbers(words[0], NULL);
    for (NSUInteger i = 1; i < words.count; i++) {
        uint32_t wid;
        CGRect want = numbers(words[i], &wid);
        id e = elements[@(wid)];
        if (!e || CGRectIsNull(want) || CGRectIsNull(inside)) continue;
        CGPoint at = CGPointZero;
        id position = attribute(e, NSAccessibilityPositionAttribute);
        if (position) AXValueGetValue((__bridge AXValueRef)position, kAXValueCGPointType, &at);
        if (CGPointEqualToPoint(at, want.origin) && CGSizeEqualToSize(real_size(e), want.size)) continue;
        // Size first makes room to move, but it can be cut short by the edge of the display, so once more after moving.
        resize(e, want.size);
        place(e, want.origin);
        resize(e, want.size);
        // Many apps have a smallest size. One that is too big for its place overlaps the next, but stays on the display.
        CGSize got = real_size(e);
        CGPoint fit = { MAX(inside.origin.x, MIN(want.origin.x, CGRectGetMaxX(inside) - got.width)),
            MAX(inside.origin.y, MIN(want.origin.y, CGRectGetMaxY(inside) - got.height)) };
        if (got.width && !CGPointEqualToPoint(fit, want.origin)) place(e, fit);
    }
}

static void shoot(uint32_t wid) {
    static dispatch_queue_t queue;      // off the main thread, so pictures never delay a key press
    if (!queue) queue = dispatch_queue_create("shoot", DISPATCH_QUEUE_SERIAL);
    id element = elements[@(wid)];
    CGFloat scale = [[NSScreen.screens valueForKeyPath:@"@min.backingScaleFactor"] doubleValue];
    dispatch_async(queue, ^{ @autoreleasepool {
        uint32_t w = wid;
        // 1 << 11 ignores clipping by the screen edge, 1 << 8 asks for full resolution
        NSArray *images = CFBridgingRelease(SLSHWCaptureWindowList(SLSMainConnectionID(), &w, 1, 1 << 11 | 1 << 8));
        if (!images.count) return;
        CGImageRef full = (__bridge CGImageRef)images[0];
        // Skip a window caught while Stage Manager is shrinking it, to keep the last good picture.
        if (element && CGImageGetWidth(full) < real_size(element).width * scale * 0.9) return;
        CGImageRef small = scaled(full, 1620, 1050);     // the switcher shows it at up to 680 x 440, on a Retina display
        answer(@{ @"shot": @(wid), @"image": data_url(small, NSBitmapImageFileTypeJPEG) });
        CGImageRelease(small);
    } });
}

static void wait_for_release(void) {
    if (CGEventSourceFlagsState(kCGEventSourceStateCombinedSessionState) & kCGEventFlagMaskAlternate)
        dispatch_after(dispatch_time(DISPATCH_TIME_NOW, 10 * NSEC_PER_MSEC), dispatch_get_main_queue(), ^{ wait_for_release(); });
    else answer(@{ @"released": @YES });
}

// Mouse: a real click on the overlay makes macOS switch to our app and, because Option is held, hide the app before it.
// So while the overlay is open its clicks are caught here and passed on as messages. macOS drops the tap if we exit.
static CFMachPortRef tap;
static CGRect area;             // empty when the overlay is closed
static BOOL held;

static CGEventRef on_mouse(CGEventTapProxy proxy, CGEventType type, CGEventRef e, void *context) {
    if (CGRectIsEmpty(area)) return e;
    if (type == kCGEventTapDisabledByTimeout) { CGEventTapEnable(tap, true); return e; }
    CGPoint p = CGEventGetLocation(e);
    if (type == kCGEventLeftMouseDown) held = CGRectContainsPoint(area, p);
    if (type != kCGEventMouseMoved && !held) return e;
    if (type == kCGEventLeftMouseUp) held = NO;
    @autoreleasepool {
        answer(@{ @"mouse": type == kCGEventLeftMouseDown ? @"mouseDown" : type == kCGEventLeftMouseUp ? @"mouseUp" : @"mouseMove",
            @"x": @(p.x), @"y": @(p.y) });
    }
    return type == kCGEventMouseMoved ? e : NULL;
}

static void watch_mouse(CGRect overlay) {
    area = overlay;
    held = NO;
    if (!tap && !CGRectIsEmpty(area)) {
        tap = CGEventTapCreate(kCGSessionEventTap, kCGHeadInsertEventTap, kCGEventTapOptionDefault,
            CGEventMaskBit(kCGEventLeftMouseDown) | CGEventMaskBit(kCGEventLeftMouseUp)
            | CGEventMaskBit(kCGEventLeftMouseDragged) | CGEventMaskBit(kCGEventMouseMoved), on_mouse, NULL);
        if (!tap) return;
        // Its own thread, so the pointer never waits for the main one.
        [NSThread detachNewThreadWithBlock:^{
            CFRunLoopAddSource(CFRunLoopGetCurrent(), CFMachPortCreateRunLoopSource(NULL, tap, 0), kCFRunLoopCommonModes);
            CFRunLoopRun();
        }];
    }
    if (tap) CGEventTapEnable(tap, !CGRectIsEmpty(area));
}

static void set_groups(NSArray<NSString *> *words) {
    NSMutableArray *all = [NSMutableArray array];
    for (NSString *word in words) {
        NSMutableArray *g = [NSMutableArray array];
        for (NSString *id in [word componentsSeparatedByString:@","]) if (id.intValue) [g addObject:@(id.intValue)];
        if (g.count) [all addObject:g];
    }
    groups = all;
    gathered = 0;
}

static void run(NSString *line) {
    NSArray<NSString *> *w = [line componentsSeparatedByString:@" "];
    if ([w[0] isEqual:@"list"]) list();
    else if ([w[0] isEqual:@"release"]) wait_for_release();
    else if ([w[0] isEqual:@"stage"]) stage();
    else if ([w[0] isEqual:@"hide"] && w.count == 2) {
        focusing = [w[1] isEqual:@"on"];
        if (!focusing) { [backdrop orderOut:nil]; staged = 0; }
        stage();
    }
    else if ([w[0] isEqual:@"pictures"]) CGRequestScreenCaptureAccess();   // macOS asks the person, but only the first time
    else if ([w[0] isEqual:@"mouse"]) watch_mouse(w.count == 5
        ? CGRectMake(w[1].doubleValue, w[2].doubleValue, w[3].doubleValue, w[4].doubleValue) : CGRectZero);
    else if ([w[0] isEqual:@"groups"]) set_groups([w subarrayWithRange:NSMakeRange(1, w.count - 1)]);
    else if ([w[0] isEqual:@"arrange"] && w.count > 1) arrange([w subarrayWithRange:NSMakeRange(1, w.count - 1)]);
    else if ([w[0] isEqual:@"focus"] && w.count == 3) focus(w[1].intValue, w[2].intValue);
    else if ([w[0] isEqual:@"shoot"]) for (NSUInteger i = 1; i < w.count; i++) shoot(w[i].intValue);
}

int main(void) {
    void *sl = dlopen("/System/Library/PrivateFrameworks/SkyLight.framework/SkyLight", RTLD_LAZY);
#define LOAD(from, name) if (!(name = dlsym(from, #name))) { fprintf(stderr, "This macOS version has no %s\n", #name); return 1; }
    LOAD(sl, SLSMainConnectionID)
    LOAD(sl, SLSCopySpacesForWindows)
    LOAD(sl, SLSSpaceGetType)
    LOAD(sl, SLSHWCaptureWindowList)
    LOAD(sl, SLSGetWindowOwner)
    LOAD(sl, SLSGetConnectionPSN)
    LOAD(sl, _SLPSSetFrontProcessWithOptions)
    LOAD(sl, _SLPSGetFrontProcess)
    LOAD(sl, SLSGetConnectionIDForPSN)
    LOAD(sl, SLSConnectionGetPID)
    LOAD(sl, SLPSPostEventRecordTo)
    LOAD(RTLD_DEFAULT, _LSCopyApplicationArrayInFrontToBackOrder)
    LOAD(RTLD_DEFAULT, _LSCopyApplicationInformationItem)
    elements = [NSMutableDictionary dictionary];
    fullscreen = [NSMutableSet set];
    searched = [NSMutableSet set];
    iconsSent = [NSMutableSet set];
    AXUIElementSetMessagingTimeout((__bridge AXUIElementRef)CFBridgingRelease(AXUIElementCreateSystemWide()), 0.5);   // for every app
    [NSApplication sharedApplication];
    NSApp.activationPolicy = NSApplicationActivationPolicyAccessory;     // no Dock icon
    make_backdrop();
    answer(@{ @"backdrop": @(backdrop.windowNumber) });

    dispatch_async(dispatch_get_global_queue(QOS_CLASS_USER_INTERACTIVE, 0), ^{
        char *line = NULL; size_t cap = 0; ssize_t n;
        while ((n = getline(&line, &cap, stdin)) > 0) {
            NSString *s = [[NSString stringWithUTF8String:line] stringByTrimmingCharactersInSet:NSCharacterSet.newlineCharacterSet];
            dispatch_async(dispatch_get_main_queue(), ^{ @autoreleasepool { run(s); } });
        }
        exit(0);    // the app closed our input, so it is gone
    });
    [NSApp run];
}
