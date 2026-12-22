#!/bin/sh
# 글꼴 원본을 받는다. sh tools/get-fonts.sh <받을 폴더>   (모두 SIL OFL, 약 36MB)
set -e
d=${1:?받을 폴더를 적어 주세요}; mkdir -p "$d"
u=https://raw.githubusercontent.com/google/fonts/main/ofl
get(){ curl -fsSL -o "$d/$2" "$u/$1"; echo "$2"; }
get ibmplexsanskr/IBMPlexSansKR-Regular.ttf IBMPlexSansKR-Regular.ttf
get ibmplexsanskr/IBMPlexSansKR-Medium.ttf IBMPlexSansKR-Medium.ttf
get ibmplexsanskr/IBMPlexSansKR-Bold.ttf IBMPlexSansKR-Bold.ttf
get 'hahmlet/Hahmlet%5Bwght%5D.ttf' Hahmlet-VF.ttf
get 'notoserifkr/NotoSerifKR%5Bwght%5D.ttf' NotoSerifKR-VF.ttf
for f in ibmplexsanskr hahmlet notoserifkr; do get $f/OFL.txt OFL-$f.txt; done
