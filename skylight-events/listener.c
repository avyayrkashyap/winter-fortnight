// Prints one JSON line when a window may have come, gone or changed place, read through the private SkyLight framework.
// Read-only: it subscribes, and never changes a window.
// Exits by itself when the app goes away (writing to the closed pipe raises SIGPIPE).
#include <ApplicationServices/ApplicationServices.h>
#include <dlfcn.h>
#include <stdio.h>
#include <string.h>

#define FN(ret, name, ...) static ret (*name)(__VA_ARGS__);
#define SKYLIGHT_FUNCTIONS \
    FN(int, SLSMainConnectionID, void) \
    FN(int, SLSRegisterNotifyProc, void *, uint32_t, void *) \
    FN(int, SLSRequestNotificationsForWindows, int, uint32_t *, int) \
    FN(int, SLSGetEventPort, int, mach_port_t *) \
    FN(CFTypeRef, SLEventCreateNextEvent, int)
SKYLIGHT_FUNCTIONS
#undef FN

enum { CLOSED = 804, REORDERED = 808, NEW = 811, ON_SCREEN = 815, OFF_SCREEN = 816, CREATED = 1325, DESTROYED = 1326,
    SPACE_SWITCHED = 1401, APP_SWITCHED = 1508 };      // Space: one of macOS's, not one of this app's
// NEW comes before CREATED, and also for the Dock's own windows, which is how Exposé starts.
static const uint32_t EVENTS[] = { CLOSED, REORDERED, NEW, ON_SCREEN, OFF_SCREEN, CREATED, DESTROYED, SPACE_SWITCHED, APP_SWITCHED };

static int cid;

static void watch_all_windows(void) {
    static uint32_t ids[8192];
    int n = 0;
    CFArrayRef list = CGWindowListCopyWindowInfo(kCGWindowListOptionAll, kCGNullWindowID);
    if (!list) return;
    for (CFIndex i = 0; i < CFArrayGetCount(list) && n < 8192; i++)
        CFNumberGetValue(CFDictionaryGetValue(CFArrayGetValueAtIndex(list, i), kCGWindowNumber), kCFNumberSInt32Type, &ids[n++]);
    CFRelease(list);
    // Each request replaces the previous list, so always send every window.
    SLSRequestNotificationsForWindows(cid, ids, n);
}

static void on_event(uint32_t id, void *data, size_t len, void *ctx, int c) {
    uint32_t wid = 0;
    if ((id == CREATED || id == DESTROYED) && len >= 12) memcpy(&wid, (char *)data + 8, 4);     // after the Space's id
    else if (id < 900 && len == 4) memcpy(&wid, data, 4);
    if (id == CREATED) watch_all_windows();
    printf("{\"id\":%u,\"window\":%u}\n", id, wid);
    fflush(stdout);
}

// Per-window events are only delivered while something empties the connection's event queue.
static void drain(CFMachPortRef port, void *msg, CFIndex size, void *info) {
    CFTypeRef e;
    while ((e = SLEventCreateNextEvent(cid))) CFRelease(e);
}

int main(void) {
    void *sl = dlopen("/System/Library/PrivateFrameworks/SkyLight.framework/SkyLight", RTLD_LAZY);
    if (!sl) { fprintf(stderr, "Could not load SkyLight: %s\n", dlerror()); return 1; }
#define FN(ret, name, ...) \
    if (!(name = dlsym(sl, #name))) { fprintf(stderr, "This macOS version has no %s\n", #name); return 1; }
    SKYLIGHT_FUNCTIONS

    cid = SLSMainConnectionID();
    mach_port_t port;
    if (SLSGetEventPort(cid, &port)) { fprintf(stderr, "WindowServer gave no event port\n"); return 1; }
    CFMachPortRef mp = CFMachPortCreateWithPort(NULL, port, drain, NULL, NULL);
    CFRunLoopAddSource(CFRunLoopGetMain(), CFMachPortCreateRunLoopSource(NULL, mp, 0), kCFRunLoopDefaultMode);

    for (size_t i = 0; i < sizeof EVENTS / sizeof *EVENTS; i++) SLSRegisterNotifyProc(on_event, EVENTS[i], NULL);
    watch_all_windows();
    CFRunLoopRun();
}
