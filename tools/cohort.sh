#!/bin/sh
# v6.0.0 (B6): the same seeds played as a lord who never marches and as one who does. sh tools/cohort.sh LIVES SEASONS [ROOT] (LIVES per half; START=random)
cd "$(dirname "$0")/.."; N=${1:-14}; Y=${2:-70}; R=${3:-.}; D=$(mktemp -d)
for i in 0 1; do F=$((40+i*N)); ROOT=$R FROM=$F JSON=$D/war$i node tools/risesim.js $N $Y >/dev/null 2>&1 & ROOT=$R PEACE=1 FROM=$F JSON=$D/peace$i node tools/risesim.js $N $Y >/dev/null 2>&1 & done; wait
# and a lord who marches but answers the neighbours too (6.0 only: 5.7 had nobody asking)
for i in 0 1; do F=$((40+i*N)); ROOT=$R REGION=1 FROM=$F JSON=$D/both$i node tools/risesim.js $N $Y >/dev/null 2>&1 & done; wait
node -e 'const fs=require("fs"),D=process.argv[1];for(const k of ["war","both","peace"]){const J=[0,1].map(i=>JSON.parse(fs.readFileSync(`${D}/${k}${i}`))),L=[].concat(...J.map(d=>d.L)),W=[].concat(...J.map(d=>d.W)),hi=L.filter(l=>l.high!=null),a=hi.map(l=>l.high-l.lord).sort((x,y)=>x-y),R={};for(const l of hi)R[l.road||"seat"]=(R[l.road||"seat"]||0)+1;console.log(`${{war:"marches, helps nobody",both:"marches, and helps",peace:"never marches"}[k]}: ${hi.length} of ${L.length} High Lord, median ${a[a.length>>1]} seasons after Lord, ${W.length} wars (${W.filter(w=>w.you).length} begun by them), ${L.filter(l=>l.dead).length} died, ${L.filter(l=>l.err).length} errors, by ${JSON.stringify(R)}`)}' $D; rm -r $D
