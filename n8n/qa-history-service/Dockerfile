FROM python:3.12-slim

WORKDIR /app

COPY server.py .
COPY dashboard.html .

RUN mkdir -p /data

EXPOSE 8001

CMD ["python", "-u", "server.py"]