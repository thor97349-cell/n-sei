"""Junta os mp3 em um arquivo só (carrega mais rápido): pacote.py pasta_som saida.json"""
import sys, os, json, base64
print(len(d := {f[:-4]: base64.b64encode(open(os.path.join(sys.argv[1], f), 'rb').read()).decode() for f in sorted(os.listdir(sys.argv[1])) if f.endswith('.mp3')}), 'sons'); json.dump(d, open(sys.argv[2], 'w'), separators=(',', ':'))
