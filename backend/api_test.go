package main

import (
	"encoding/json"
	"errors"
	"io"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"testing"
	"testing/iotest"
)

func TestAPI(t *testing.T) {
	handler := routes("")
	const jsonType = "application/json"
	const valid = `{"operation":"add","a":0,"b":5}`
	tests := []struct {
		name, method, contentType, body string
		status                          int
	}{
		{"valid", "POST", jsonType + "; charset=utf-8", valid + "\n", 200},
		{"method", "GET", jsonType, "", 405},
		{"wrong type", "POST", "text/plain", valid, 415},
		{"empty", "POST", jsonType, "", 400},
		{"null", "POST", jsonType, "null", 400},
		{"syntax", "POST", jsonType, "{", 400},
		{"trailing JSON", "POST", jsonType, valid + "{}", 400},
		{"unknown field", "POST", jsonType, `{"operation":"sqrt","a":4,"x":1}`, 400},
		{"wrong type of operand", "POST", jsonType, `{"operation":"sqrt","a":"4"}`, 400},
		{"out of range", "POST", jsonType, `{"operation":"sqrt","a":1e400}`, 400},
		{"missing operand", "POST", jsonType, `{"operation":"add","a":4,"b":null}`, 422},
		{"division by zero", "POST", jsonType, `{"operation":"divide","a":1,"b":0}`, 422},
		{"too large", "POST", jsonType, valid + strings.Repeat(" ", maxBody), 413},
	}
	for _, tc := range tests {
		t.Run(tc.name, func(t *testing.T) {
			req := httptest.NewRequest(tc.method, "/api/calculate", strings.NewReader(tc.body))
			req.Header.Set("Content-Type", tc.contentType)
			rec := httptest.NewRecorder()
			handler.ServeHTTP(rec, req)
			if rec.Code != tc.status || rec.Header().Get("Content-Type") != jsonType {
				t.Fatalf("unexpected response: %d %v %s", rec.Code, rec.Header(), rec.Body)
			}
			if tc.status == 405 && rec.Header().Get("Allow") != "POST" {
				t.Error("missing Allow: POST")
			}
			var out struct {
				Result *float64 `json:"result"`
				Error  string   `json:"error"`
			}
			if err := json.Unmarshal(rec.Body.Bytes(), &out); err != nil {
				t.Fatal(err)
			}
			if tc.status == 200 {
				if out.Result == nil || *out.Result != 5 || out.Error != "" {
					t.Errorf("unexpected result: %s", rec.Body)
				}
			} else if out.Error == "" || out.Result != nil {
				t.Errorf("expected only an error: %s", rec.Body)
			}
		})
	}
}

func TestInterruptedRequest(t *testing.T) {
	req := httptest.NewRequest("POST", "/api/calculate", iotest.ErrReader(errors.New("interrupted")))
	req.Header.Set("Content-Type", "application/json")
	rec := httptest.NewRecorder()
	routes("").ServeHTTP(rec, req)
	if rec.Code != http.StatusBadRequest {
		t.Errorf("got %d, want 400", rec.Code)
	}
}

func TestStaticSiteAndAPIRouting(t *testing.T) {
	dir := t.TempDir()
	if err := os.WriteFile(filepath.Join(dir, "index.html"), []byte("calculator"), 0600); err != nil {
		t.Fatal(err)
	}
	handler := routes(dir)
	for _, path := range []string{"/", "/api/missing"} {
		rec := httptest.NewRecorder()
		handler.ServeHTTP(rec, httptest.NewRequest("GET", path, nil))
		body, _ := io.ReadAll(rec.Result().Body)
		if path == "/" && (rec.Code != 200 || string(body) != "calculator") {
			t.Errorf("frontend: %d %s", rec.Code, body)
		}
		if path != "/" && (rec.Code != 404 || !json.Valid(body)) {
			t.Errorf("api: %d %s", rec.Code, body)
		}
	}
}
