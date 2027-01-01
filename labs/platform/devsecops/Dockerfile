FROM python:3.13-alpine
WORKDIR /srv
COPY --chmod=0444 service.py .
USER 10001:10001
HEALTHCHECK --interval=5s --timeout=2s CMD ["python", "-c", "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8080/healthz',timeout=1)"]
CMD ["python", "-B", "service.py"]
