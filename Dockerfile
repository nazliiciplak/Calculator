FROM node:24-alpine AS web
WORKDIR /web
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci --no-fund --no-audit
COPY frontend/ ./
RUN npm run build

FROM golang:1.25-alpine AS api
WORKDIR /src
COPY backend/ ./
RUN CGO_ENABLED=0 go build -trimpath -o /calculator .

FROM scratch
COPY --from=api /calculator /calculator
COPY --from=web /web/dist /public
USER 65532:65532
EXPOSE 8080
ENTRYPOINT ["/calculator", "-static", "/public"]
