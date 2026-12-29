#!/bin/zsh
cd -- "${0:a:h}" || exit 1
url="http://localhost:8765"
if curl --noproxy '*' --silent --fail --max-time 2 "$url/mark.svg" | cmp -s - static/mark.svg; then
  open "$url"
  exit 0
fi
python3 ledger.py &
server_pid=$!
trap 'kill "$server_pid" 2>/dev/null' EXIT
for attempt in {1..40}; do
  kill -0 "$server_pid" 2>/dev/null || exit 1
  if curl --noproxy '*' --silent --fail --max-time 1 "$url/mark.svg" | cmp -s - static/mark.svg; then
    open "$url"
    wait "$server_pid"
    exit $?
  fi
  sleep 0.25
done
print "가계부를 열지 못했어요. 서버 메시지를 확인해 주세요."
exit 1
