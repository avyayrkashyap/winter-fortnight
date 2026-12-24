// Prints one JSON line per WindowServer event, read through the private SkyLight framework.
// Read-only: it subscribes and asks questions, and never changes a window.
// Exits by itself when the app goes away (writing to the closed pipe raises SIGPIPE).
#include <ApplicationServices/ApplicationServices.h>
#include <dlfcn.h>
#include <libproc.h>
#include <stdio.h>
#include <string.h>
#include <sys/time.h>

#define FN(ret, name, ...) static ret (*name)(__VA_ARGS__);
#define SKYLIGHT_FUNCTIONS \
    FN(int, SLSMainConnectionID, void) \
    FN(int, SLSRegisterNotifyProc, void *, uint32_t, void *) \
    FN(int, SLSRequestNotificationsForWindows, int, uint32_t *, int) \
    FN(int, SLSGetEventPort, int, mach_port_t *) \
    FN(CFTypeRef, SLEventCreateNextEvent, int) \
    FN(uint64_t, SLSGetActiveSpace, int) \
    FN(int, _SLPSGetFrontProcess, ProcessSerialNumber *) \
    FN(int, SLSGetConnectionIDForPSN, int, ProcessSerialNumber *, int *) \
    FN(int, SLSConnectionGetPID, int, pid_t *)
SKYLIGHT_FUNCTIONS
#undef FN

static int cid;
// window id -> app name. Entries outlive their window, so "closed" events can still be named.
// ponytail: never pruned; a few dozen bytes per window opened while logging.
static CFMutableDictionaryRef owners;

static void watch_all_windows(void) {
    static uint32_t ids[8192];
    int n = 0;
    CFArrayRef list = CGWindowListCopyWindowInfo(kCGWindowListOptionAll, kCGNullWindowID);
    if (!list) return;
    for (CFIndex i = 0; i < CFArrayGetCount(list) && n < 8192; i++) {
        CFDictionaryRef w = CFArrayGetValueAtIndex(list, i);
        CFNumberGetValue(CFDictionaryGetValue(w, kCGWindowNumber), kCFNumberSInt32Type, &ids[n]);
        CFStringRef name = CFDictionaryGetValue(w, kCGWindowOwnerName);
        if (name) CFDictionarySetValue(owners, (void *)(uintptr_t)ids[n], name);
        n++;
    }
    CFRelease(list);
    // Each request replaces the previous list, so always send every window.
    SLSRequestNotificationsForWindows(cid, ids, n);
}

static void print_app(const char *name) {
    printf(",\"app\":\"");
    for (const char *c = name; *c; c++) {
        if (*c == '"' || *c == '\\') putchar('\\');
        if ((unsigned char)*c >= 0x20) putchar(*c);
    }
    putchar('"');
}

static void print_window(uint32_t wid) {
    printf(",\"window\":%u", wid);
    CFStringRef name = CFDictionaryGetValue(owners, (void *)(uintptr_t)wid);
    if (!name) {    // a new window's first event can arrive before its "created" event
        watch_all_windows();
        name = CFDictionaryGetValue(owners, (void *)(uintptr_t)wid);
    }
    char buf[256];
    if (name && CFStringGetCString(name, buf, sizeof buf, kCFStringEncodingUTF8)) print_app(buf);
}

static void on_event(uint32_t id, void *data, size_t len, void *ctx, int c) {
    struct timeval t;
    gettimeofday(&t, NULL);
    printf("{\"time\":%lld,\"id\":%u", t.tv_sec * 1000LL + t.tv_usec / 1000, id);

    if ((id == 1325 || id == 1326) && len >= 12) {          // window created / destroyed
        uint64_t space; uint32_t wid;
        memcpy(&space, data, 8);
        memcpy(&wid, (char *)data + 8, 4);
        if (id == 1325) watch_all_windows();
        printf(",\"space\":%llu", space);
        print_window(wid);
    } else if (id >= 800 && id < 900 && len == 4) {         // events about one window
        uint32_t wid;
        memcpy(&wid, data, 4);
        print_window(wid);
    } else if ((id == 1327 || id == 1328) && len >= 8) {    // space created / destroyed
        uint64_t space;
        memcpy(&space, data, 8);
        printf(",\"space\":%llu", space);
    } else if (id == 1401) {                                // active space changed
        printf(",\"space\":%llu", SLSGetActiveSpace(cid));
    } else if (id == 1508) {                                // frontmost app changed
        ProcessSerialNumber psn; int owner; pid_t pid; char name[256];
        if (!_SLPSGetFrontProcess(&psn) && !SLSGetConnectionIDForPSN(cid, &psn, &owner)
            && !SLSConnectionGetPID(owner, &pid) && proc_name(pid, name, sizeof name) > 0) print_app(name);
    }
    printf(",\"bytes\":%zu}\n", len);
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
    owners = CFDictionaryCreateMutable(NULL, 0, NULL, &kCFTypeDictionaryValueCallBacks);

    mach_port_t port;
    if (SLSGetEventPort(cid, &port)) { fprintf(stderr, "WindowServer gave no event port\n"); return 1; }
    CFMachPortRef mp = CFMachPortCreateWithPort(NULL, port, drain, NULL, NULL);
    CFRunLoopAddSource(CFRunLoopGetMain(), CFMachPortCreateRunLoopSource(NULL, mp, 0), kCFRunLoopDefaultMode);

    // Subscribe widely so undocumented ids show up too. 700-799 is left out because it covers
    // keyboard and mouse input. SkyLight rejects ids it doesn't know, which is fine.
    for (uint32_t id = 1; id < 2000; id++)
        if (id < 700 || id > 799) SLSRegisterNotifyProc(on_event, id, NULL);
    watch_all_windows();
    CFRunLoopRun();
}
