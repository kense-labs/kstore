.PHONY: catalog check-catalog verify-apps verify-server build-server web-install web-dev web-build web-test serve check

K ?= k
PORT ?= 4180

catalog:
	node scripts/build-catalog.mjs

check-catalog:
	node scripts/build-catalog.mjs --check

verify-apps:
	node scripts/verify-apps.mjs

verify-server:
	$(K) verify server/main.k --solver builtin --stats

build-server:
	mkdir -p build
	$(K) build server/main.k -o build/kstore-server

web-install:
	cd web && npm install

web-dev: catalog
	cd web && npm run dev

web-build: catalog
	cd web && npm run build

web-test: catalog
	cd web && npm test

serve: web-build build-server
	./build/kstore-server --port $(PORT) --dir web/dist

check: catalog check-catalog verify-apps verify-server build-server web-test web-build
