#!/bin/bash
route_traffic() {
    echo "Routing traffic to $1"
    case $1 in
        "blue") upstreams="[{\"dial\":\"zerodowndeploy-blue:3000\"}]" ;;
        "green") upstreams="[{\"dial\":\"zerodowndeploy-green:3000\"}]" ;;
        *) echo "Invalid: $1"; return 1 ;;
    esac
    docker compose exec zerodowndeploy-caddy curl \
        -H "Content-Type: application/json" \
        -d "$upstreams" \
        -X PATCH http://localhost:2019/config/apps/http/servers/srv0/routes/0/handle/0/upstreams
}
up() {
    docker compose up -d "zerodowndeploy-$1"
}
down() {
    docker compose down "zerodowndeploy-$1"
}
wait_healthy() {
    for i in {1..30}; do
        if docker compose exec "zerodowndeploy-$1" curl -I --fail-with-body http://localhost:3000/health >/dev/null 2>&1; then
            echo "$1 is healthy"; return 0
        fi
        echo "Health check attempt $i/30"; sleep 2
    done
    return 1
}