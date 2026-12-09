#!/bin/sh
# Sitenin test kopyasını yerel API'ye bağlar
rm -rf ${DEV:-/home/claude/dev}/site && cp -r ${REPO:-/home/claude/ajandoapp.github.io} ${DEV:-/home/claude/dev}/site && rm -rf ${DEV:-/home/claude/dev}/site/.git
sed -i "s#https://oasjmcfknvhqwwdbugeo.supabase.co#http://127.0.0.1:8787#" ${DEV:-/home/claude/dev}/site/config.js
