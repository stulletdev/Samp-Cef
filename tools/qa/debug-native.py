"""Debug only a newly spawned QA executable; report exceptions, never attach to GTA.

The debuggee is detached (not killed) if this diagnostic script exits early.
"""
import ctypes as c
from ctypes import wintypes as w
from pathlib import Path
import struct
import subprocess
import sys

k = c.WinDLL('kernel32', use_last_error=True)
class ExceptionRecord(c.Structure):
    _fields_ = [('code', w.DWORD), ('flags', w.DWORD), ('record', c.c_void_p),
                ('address', c.c_void_p), ('count', w.DWORD), ('info', c.c_size_t*15)]
class ExceptionInfo(c.Structure):
    _fields_ = [('record', ExceptionRecord), ('first_chance', w.DWORD)]
class DebugString(c.Structure):
    _fields_ = [('data', c.c_void_p), ('unicode', w.WORD), ('length', w.WORD)]
class Info(c.Union):
    _fields_ = [('exception', ExceptionInfo), ('string', DebugString), ('raw', c.c_byte*160)]
class DebugEvent(c.Structure):
    _fields_ = [('code', w.DWORD), ('pid', w.DWORD), ('tid', w.DWORD), ('info', Info)]
class Module(c.Structure):
    _fields_ = [('size', w.DWORD), ('id', w.DWORD), ('pid', w.DWORD),
                ('global_usage', w.DWORD), ('usage', w.DWORD), ('base', c.c_void_p),
                ('length', w.DWORD), ('handle', w.HMODULE), ('name', w.WCHAR*256), ('path', w.WCHAR*260)]
k.OpenProcess.restype = w.HANDLE
k.OpenThread.restype = w.HANDLE
k.CreateToolhelp32Snapshot.restype = w.HANDLE
k.CloseHandle.argtypes = [w.HANDLE]
k.ReadProcessMemory.argtypes = [w.HANDLE, c.c_void_p, c.c_void_p, c.c_size_t, c.POINTER(c.c_size_t)]
k.Wow64GetThreadContext.argtypes = [w.HANDLE, c.c_void_p]
k.Module32FirstW.argtypes = [w.HANDLE, c.POINTER(Module)]
k.Module32NextW.argtypes = [w.HANDLE, c.POINTER(Module)]

child = subprocess.Popen(sys.argv[1:], creationflags=2)
k.DebugSetProcessKillOnExit(False)
process = k.OpenProcess(0x410, False, child.pid)

def read(addr, size):
    data = c.create_string_buffer(size)
    count = c.c_size_t()
    k.ReadProcessMemory(process, addr, data, size, c.byref(count))
    return data.raw[:count.value]

def report(event):
    modules = []
    snapshot = k.CreateToolhelp32Snapshot(0x18, child.pid)
    entry = Module(); entry.size = c.sizeof(entry)
    valid = k.Module32FirstW(snapshot, c.byref(entry))
    while valid:
        modules.append((entry.base, entry.length, entry.name))
        valid = k.Module32NextW(snapshot, c.byref(entry))
    k.CloseHandle(snapshot)
    def label(addr):
        return next((f'{name}+0x{addr-base:x}' for base, size, name in modules if base <= addr < base+size), f'0x{addr:x}')
    exception = event.info.exception
    print(f'EXCEPTION 0x{exception.record.code:08x} at {label(exception.record.address)} first_chance={exception.first_chance}', flush=True)
    thread = k.OpenThread(8, False, event.tid)
    try:
        context = c.create_string_buffer(716); struct.pack_into('<I', context, 0, 0x10007)
        if k.Wow64GetThreadContext(thread, context):
            for name, offset in [('Edi',156),('Esi',160),('Ebx',164),('Edx',168),('Ecx',172),('Eax',176),('Ebp',180),('Eip',184),('Esp',196)]:
                value = struct.unpack_from('<I', context, offset)[0]
                print(f'{name}=0x{value:x} {label(value)}', flush=True)
                if name in ['Ebx', 'Esi']:
                    print('POINTED MEMORY', name, read(max(0,value-32),128).hex(' '), flush=True)
            esp = struct.unpack_from('<I', context, 196)[0]
            stack = read(esp, 32768)
            candidates = []
            for offset in range(0, len(stack)-3, 4):
                addr = struct.unpack_from('<I', stack, offset)[0]
                text = label(addr)
                if '+' in text: candidates.append(f'+0x{offset:x}: {text}')
            print('STACK CANDIDATES (not a reconstructed call stack):\n' + '\n'.join(candidates[:60]), flush=True)
            import re
            for text in re.findall(rb'[\x20-\x7e]{12,}', stack):
                print('STACK TEXT:', text.decode('ascii'), flush=True)
    finally:
        k.CloseHandle(thread)
    dbg = c.WinDLL('dbghelp', use_last_error=True)
    dbg.MiniDumpWriteDump.argtypes = [w.HANDLE, w.DWORD, w.HANDLE, w.DWORD, c.c_void_p, c.c_void_p, c.c_void_p]
    import msvcrt
    destination = Path('.impeccable/review/cef-smoke-failure.dmp')
    with destination.open('wb') as dump:
        result = dbg.MiniDumpWriteDump(process, child.pid, msvcrt.get_osfhandle(dump.fileno()), 0x40, None, None, None)
    print('DUMP:', destination, 'written=', result, flush=True)

initial_break = True
exited = False
exit_code = 1
try:
    while True:
        event = DebugEvent()
        if not k.WaitForDebugEvent(c.byref(event), 10000):
            if c.get_last_error() == 121: continue
            raise c.WinError(c.get_last_error())
        status = 0x10002
        if event.code == 1:
            exc = event.info.exception
            if exc.record.code == 0x80000003 and initial_break:
                initial_break = False
            else:
                if exc.record.code == 0x80000003 or not exc.first_chance: report(event)
                status = 0x80010001
        elif event.code == 8:
            value = event.info.string
            message = read(value.data, value.length*(2 if value.unicode else 1))
            print('DEBUG:', message.decode('utf-16le' if value.unicode else 'utf-8', 'replace'), flush=True)
        elif event.code == 5:
            exit_code = struct.unpack_from('<I', event.info.raw)[0]
            exited = True
        k.ContinueDebugEvent(event.pid, event.tid, status)
        if exited: break
finally:
    if not exited: k.DebugActiveProcessStop(child.pid)
    k.CloseHandle(process)
print('DEBUGGEE EXIT:', exit_code, flush=True)
sys.exit(0 if exit_code == 0 else 1)
