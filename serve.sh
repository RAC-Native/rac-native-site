#!/bin/sh
# Local preview of the RAC Native site. Open http://localhost:8080 after starting it.
# (A server is needed: browsers block JavaScript modules opened straight from file://.)
cd "$(dirname "$0")" && exec python3 -m http.server "${1:-8080}" --bind 127.0.0.1
