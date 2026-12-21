SHELL := /bin/bash
.PHONY: build test render mac windows
build: mac

render:
	python3 scripts/render.py

test: render
	python3 tests/bridge.py
	python3 tests/windows_cli.py
	python3 tests/vision.py
	python3 tests/verify.py
	python3 tests/debug_access.py
	python3 tests/idle.py
	node --check src/app.js
	node --check src/desktop.js
	@set -e; for t in tests/*.js; do echo "$$t"; node --unhandled-rejections=strict "$$t" build/index.html; done

mac: test
	cargo build --locked --release --manifest-path src-tauri/Cargo.toml --target aarch64-apple-darwin
	cargo build --locked --release --manifest-path src-tauri/Cargo.toml --target x86_64-apple-darwin
	python3 scripts/package.py mac

windows: test
	CARGO_TARGET_X86_64_PC_WINDOWS_GNU_LINKER="$(CURDIR)/scripts/mingw-link" CC_x86_64_pc_windows_gnu=x86_64-w64-mingw32-clang AR_x86_64_pc_windows_gnu=llvm-ar RC_x86_64_pc_windows_gnu=x86_64-w64-mingw32-windres cargo build --locked --release --manifest-path src-tauri/Cargo.toml --target x86_64-pc-windows-gnu
	python3 scripts/package.py windows
