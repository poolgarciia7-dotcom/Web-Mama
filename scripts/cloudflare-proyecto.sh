#!/usr/bin/env bash
# Busca el proyecto de Cloudflare Pages y, si no existe, lo crea. Deja su dirección en la
# salida «web» del paso (el nombre.pages.dev puede llevar un añadido si ya estaba cogido).
# Sin los secretos de Cloudflare no hace nada. Lo usa .github/workflows/deploy.yml.
set -euo pipefail

if [ -z "${CLOUDFLARE_API_TOKEN:-}" ] || [ -z "${CLOUDFLARE_ACCOUNT_ID:-}" ]; then
  echo "Sin los secretos de Cloudflare: solo se publica en GitHub Pages (ver GUIA-EDITAR.md)."
  exit 0
fi

API="${CLOUDFLARE_API:-https://api.cloudflare.com/client/v4}/accounts/$CLOUDFLARE_ACCOUNT_ID/pages/projects"
llamar() { curl -sS -H "Authorization: Bearer $CLOUDFLARE_API_TOKEN" -H 'Content-Type: application/json' "$@"; }

respuesta=$(llamar "$API/$PROYECTO")
# 8000007 = el proyecto no existe
if [ "$(jq -r '.errors[0].code // empty' <<<"$respuesta")" = 8000007 ]; then
  echo "Creando el proyecto $PROYECTO…"
  respuesta=$(llamar -X POST "$API" --data "$(jq -nc --arg n "$PROYECTO" '{name: $n, production_branch: "main"}')")
fi

direccion=$(jq -r '.result.subdomain // empty' <<<"$respuesta")
if [ -z "$direccion" ]; then
  echo "::error::Cloudflare no ha aceptado la llave o el número de cuenta: $(jq -c '.errors' <<<"$respuesta")"
  exit 1
fi
echo "web=https://$direccion" >> "$GITHUB_OUTPUT"
echo "::notice::La web de Cloudflare está en https://$direccion"
