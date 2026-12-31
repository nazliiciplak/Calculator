package main

import (
	"flag"
	"log"
	"net/http"
	"time"
)

func main() {
	addr := flag.String("addr", ":8080", "HTTP listen address")
	static := flag.String("static", "", "directory containing the built frontend")
	flag.Parse()
	server := &http.Server{
		Addr:              *addr,
		Handler:           routes(*static),
		ReadHeaderTimeout: 5 * time.Second,
		ReadTimeout:       10 * time.Second,
		WriteTimeout:      10 * time.Second,
		IdleTimeout:       60 * time.Second,
	}
	log.Printf("Calculator listening on %s", *addr)
	log.Fatal(server.ListenAndServe())
}
