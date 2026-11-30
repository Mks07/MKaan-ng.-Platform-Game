#!/usr/bin/env bash
# Başsız Edge ile test / ekran görüntüsü. Oyunun kendisi değişmez; çıktılar geçici klasöre yazılır.
#   bash tests/calistir.sh test                     -> 16 bölüm testi
#   bash tests/calistir.sh ses                      -> müzik ve ses efektleri testi
#   bash tests/calistir.sh shot-1-school shot-9-sky -> görüntüler (ground, tower, sky, brick, school, schoolopen, enter)
#   WS=740,360 bash tests/calistir.sh shot-4-sky    -> başka pencere boyutu
DIR="$(cd "$(dirname "$0")" && pwd)"
ROOT="$(dirname "$DIR")"
export ROOT_URL="file:///$(cygpath -m "$ROOT")/"
OUT="${TEST_OUT:-$(cygpath -u "$TEMP")/kelime-kosusu-test}"
mkdir -p "$OUT"
EDGE="/c/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"
[ -x "$EDGE" ] || EDGE="/c/Program Files/Microsoft/Edge/Application/msedge.exe"
perl -0pe 's#<head>#<head><base href="$ENV{ROOT_URL}"><script src="tests/sunucu.js"></script><script>window.__errs=[];window.onerror=function(m,s,l){__errs.push(m+" "+s+":"+l)};(function(){var o=console.error;console.error=function(){__errs.push([].slice.call(arguments).map(String).join(" "));o.apply(console,arguments)}})();</script>#; s#<script src="js/bulut.js"></script>#<script src="js/bulut.js"></script><script>__srv.begin();</script><script src="api/kayit.js"></script><script>__srv.end();</script>#; s#<script src="js/game.js"></script>#<script>Engine.start=function(u,r){window.__u=u;window.__r=r};</script><script src="js/game.js"></script><script src="tests/test.js"></script>#' "$ROOT/index.html" > "$OUT/test.html"
[ "$1" = ses ] && sed -i 's#src="tests/test.js"#src="tests/ses.js"#' "$OUT/test.html"
URL="file:///$(cygpath -m "$OUT")/test.html"
OPT=(--headless=new --disable-gpu --no-first-run --disable-extensions --disable-sync --disable-background-networking "--user-data-dir=$(cygpath -w "$OUT")\temizprofil")
if [ "$1" = ses ]; then
  # Gerçek zaman gerekir (ses saati): sonuç konsol günlüğünden okunur, tarayıcı ~45 sn sonra kapatılır
  rm -f "$OUT/ses.log"
  timeout 45 "$EDGE" "${OPT[@]}" --autoplay-policy=no-user-gesture-required --mute-audio --enable-logging --log-file="$(cygpath -w "$OUT")\ses.log" --remote-debugging-port=0 "$URL" >/dev/null 2>&1
  grep -aoE 'SES\| .*' "$OUT/ses.log" | sed -E 's/^SES\| //; s/", source:.*//' | tee "$OUT/sonuc.txt"
  [ -s "$OUT/sonuc.txt" ] || { echo "SONUÇ YOK: $OUT/ses.log dosyasına bakın"; exit 1; }
  perl "$DIR/degerlendir.pl" ses "$OUT/sonuc.txt"; exit $?
elif [ "$1" = test ]; then
  timeout 400 "$EDGE" "${OPT[@]}" --timeout=300000 --dump-dom "$URL#test" 2>/dev/null > "$OUT/dom.html"
  perl -0ne 'print "$1\n" if /<pre id="SONUC">(.*?)<\/pre>/s' "$OUT/dom.html" | tee "$OUT/sonuc.txt"
  [ -s "$OUT/sonuc.txt" ] || { echo "SONUÇ YOK: $OUT/dom.html dosyasına bakın"; exit 1; }
  perl "$DIR/degerlendir.pl" test "$OUT/sonuc.txt"; exit $?
else
  for s in "$@"; do
    timeout 60 "$EDGE" "${OPT[@]}" "--window-size=${WS:-960,540}" --hide-scrollbars "--screenshot=$(cygpath -w "$OUT")\\$s.png" "$URL#$s" >/dev/null 2>&1
    echo "$OUT/$s.png"
  done
fi
