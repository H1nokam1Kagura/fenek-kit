FROM nginxinc/nginx-unprivileged:stable-alpine@sha256:f5116ed4606f3eb015dd4a8e28cb9b351476dc0ad4bc6e9f93b19cec130cdf03
LABEL org.opencontainers.image.title="FENEK Kit" \
      org.opencontainers.image.description="Static public illustrations and recorded examples; not the private FENEK engine" \
      org.opencontainers.image.source="https://github.com/H1nokam1Kagura/fenek-kit" \
      org.opencontainers.image.licenses="Apache-2.0"
COPY --chown=101:101 index.html examples.html runs.html /usr/share/nginx/html/
COPY --chown=101:101 css/ /usr/share/nginx/html/css/
COPY --chown=101:101 js/ /usr/share/nginx/html/js/
COPY --chown=101:101 data/ /usr/share/nginx/html/data/
COPY --chown=101:101 gallery/ /usr/share/nginx/html/gallery/
COPY --chown=101:101 img/ /usr/share/nginx/html/img/
COPY --chown=101:101 docs/ /usr/share/nginx/html/docs/
COPY --chown=101:101 README.md MIRROR.md LICENSE NOTICE CITATION.cff CHANGELOG.md /usr/share/nginx/html/
EXPOSE 8080
