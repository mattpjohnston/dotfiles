---
name: c-cpp-craft
description: Build, debug, test, and review C and C++ code using clang/gcc, CMake/Make, clang-tidy, sanitizers (ASan/UBSan), and Valgrind. Use for memory ownership, UB prevention, bounds safety, RAII, and systems verification.
disable-model-invocation: true
---

# C and C++ craft

Apply to the change at hand; repo instructions win.

## Toolchain and build hygiene

- Respect the project's declared C or C++ standard and build system (Make, CMake, Meson, or direct compiler flags). Compile cleanly with `-Wall -Wextra -Wpedantic` (and `-Wconversion` / `-Wshadow` when practical) and treat warnings as defects to fix, not silence.
- Run `clang-tidy` when a `compile_commands.json` exists, and format only when the project defines `.clang-format`.

## Undefined behavior and bounds discipline

- Never rely on undefined behavior: signed integer overflow, null or dangling pointer dereference, out-of-bounds reads or writes, use-after-free, double-free, uninitialized reads, strict-aliasing violations (use `memcpy` or `std::bit_cast` for type punning), or data races.
- Use fixed-width integer types (`uint32_t`, `int64_t`) for binary formats and protocols, and `size_t` for object sizes and array indices. Check arithmetic for overflow before allocating (`count > SIZE_MAX / elem_size`) and guard signed-to-unsigned conversions explicitly.
- Never use unbounded C string or I/O functions (`gets`, `strcpy`, `strcat`, `sprintf`, bare `%s` in `scanf`); always pass explicit buffer lengths, verify truncation on `snprintf`, and guarantee null termination.

## Ownership and resource lifetime

- **In C:** assign every allocation, file descriptor, and lock one clear owner and a single exit path (`goto cleanup;` with zero-initialized handles) so partial failures never leak resources. Check every `malloc`/`calloc`/`realloc` return (`void *tmp = realloc(p, n);` so failure does not overwrite `p`) and every syscall/I/O return including `close()` and `fclose()` on writes.
- **In C++:** enforce RAII everywhere (`std::unique_ptr`, `std::vector`, `std::string`, `std::scoped_lock`); avoid raw owning `new`/`delete`. Follow the Rule of Zero (or Rule of Five when writing a low-level resource wrapper).
- **In C++:** pass non-owning views (`std::span`, `std::string_view`) rather than raw pointer + length pairs, never return a view or reference to a local or temporary, mark single-argument constructors `explicit`, and prefer `const`, `constexpr`, and `enum class`.

## Concurrency and portability

- Synchronize all shared mutable state with atomics or mutexes (never use `volatile` for thread synchronization). Avoid holding locks across blocking I/O or unknown callbacks.
- Do not assume struct padding, endianness, pointer size, or `char` signedness; serialize wire and disk formats explicitly byte-by-byte.

## Verification

- Test edge cases (zero-length inputs, maximum sizes, malformed inputs, allocation/I/O failure paths) under AddressSanitizer and UndefinedBehaviorSanitizer (`-fsanitize=address,undefined -fno-omit-frame-pointer -g`), and use ThreadSanitizer (`-fsanitize=thread`) for multithreaded code or Valgrind on Linux when sanitizers are unavailable.
- Run the project's build, test suite, and sanitizer/linter checks and report exact commands and outcomes.

## Related

- [C++ Core Guidelines](https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines) · [SEI CERT C Coding Standard](https://wiki.sei.cmu.edu/confluence/display/c/SEI+CERT+C+Coding+Standard)
- Grounded in *Effective C*, *Modern C*, *C++ Core Guidelines*, and *Effective Modern C++*.
