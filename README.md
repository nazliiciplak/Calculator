# Forma Calculator

A keyboard- and touch-friendly calculator built with React, TypeScript and Go. The browser edits numbers and displays results. The Go service performs all seven arithmetic operations.

[Coverage report](COVERAGE.md) · [AI assistance and prompts](PROMPTS.md)

## Quick start

Clone the repository and run the following commands from its root.

```sh
git clone https://github.com/nazliiciplak/Calculator.git
cd Calculator
```

### Docker

With Docker installed, build and run the full application.

```sh
docker build -t forma-calculator .
docker run --rm -p 8080:8080 forma-calculator
```

Open [localhost:8080](http://localhost:8080). The final image contains a non-root Go server and the compiled frontend.

### Local development

Use Go 1.23 or newer and Node.js 24 with npm. No database, API keys or environment files are required.

Start the API in one terminal.

```sh
cd backend
go run .
```

Start the frontend in a second terminal from the repository root.

```sh
cd frontend
npm ci
npm run dev
```

Open the URL printed by Vite, normally [localhost:5173](http://localhost:5173). Vite forwards `/api` to `127.0.0.1:8080`.

To serve a production build locally, stop both development servers and run these commands from the repository root after `npm ci` in `frontend`.

```sh
cd frontend
npm run build
cd ../backend
go run . -static ../frontend/dist
```

Open [localhost:8080](http://localhost:8080). The `-addr` flag changes the listen address, for example `-addr :9000`.

## Using the calculator

- Enter numbers with the keypad or keyboard. Use `+`, `-`, `*`, `/` or `^`, followed by a second number and Enter or `=`.
- Use `R` for square root, `%` for percentage and `N` to change the sign. Both a comma and a period enter a decimal point.
- Backspace removes a digit or cancels a pending operator. Escape or **AC** clears the current calculation. After an invalid operation, type a replacement value and retry.
- Select a history entry to reuse its value. The last 20 successful results live in memory until you clear history or reload the page.

Operations run left to right, like a pocket calculator. For example, `2 + 3 × 4 =` gives `20`. Unary operations apply immediately to the current number. Entering `2 + 9`, then square root and equals, gives `5`. Percent always divides by 100, so `200 × 15 % =` gives `30`.

## HTTP API

Send one JSON object to `POST /api/calculate` with `Content-Type: application/json`. Use JSON numbers for operands. A missing or null operand counts as absent. The request limit is 4 KiB.

| Operation | Example request | Successful response |
| --- | --- | --- |
| Addition | `{"operation":"add","a":8,"b":2}` | `{"result":10}` |
| Subtraction | `{"operation":"subtract","a":8,"b":2}` | `{"result":6}` |
| Multiplication | `{"operation":"multiply","a":8,"b":2}` | `{"result":16}` |
| Division | `{"operation":"divide","a":8,"b":2}` | `{"result":4}` |
| Exponentiation | `{"operation":"power","a":2,"b":8}` | `{"result":256}` |
| Square root | `{"operation":"sqrt","a":81}` | `{"result":9}` |
| Percentage | `{"operation":"percent","a":15}` | `{"result":0.15}` |

Try a success and an error against the running server.

```sh
curl -i http://localhost:8080/api/calculate \
  -H 'Content-Type: application/json' \
  -d '{"operation":"divide","a":7,"b":2}'
# 200  {"result":3.5}

curl -i http://localhost:8080/api/calculate \
  -H 'Content-Type: application/json' \
  -d '{"operation":"divide","a":7,"b":0}'
# 422  {"error":"Cannot divide by zero."}
```

| Status | Meaning |
| --- | --- |
| 400 | Malformed JSON, unknown field, multiple values or invalid type |
| 405 | Method other than POST |
| 413 | Request exceeds 4 KiB |
| 415 | Missing or unsupported content type |
| 422 | Unknown operation, wrong operand count, division by zero, non-real result or overflow |

## Design decisions

- **One stateless endpoint.** The operations share the same request shape, validation and error format. `backend/api.go` handles HTTP. `backend/calculator.go` evaluates requests without an HTTP dependency. Operand pointers preserve the distinction between zero and a missing number.
- **Predictable input.** `frontend/src/calculator.ts` keeps the current entry as text so trailing decimals survive editing. Both input methods use the same transitions. The React component queues actions so fast typing stays ordered while the API responds. A request times out after six seconds.
- **Precision.** Go uses `float64`. The UI accepts 15 typed digits and normally displays 15 significant digits, keeping the full returned value for chaining. Binary rounding and underflow are possible. This calculator is intended for general arithmetic, not exact currency accounting. `0^0` follows Go's `math.Pow` convention and returns `1`.
- **Small deployment.** The service uses the Go standard library. Serving the built UI and API from one origin avoids a second production server and cross-origin configuration.

## Tests and coverage

Run the following from the repository root after installing frontend dependencies.

```sh
cd backend
go test -coverprofile=coverage.out ./...
go tool cover -func=coverage.out
go tool cover -html=coverage.out -o coverage.html
go vet ./...
cd ../frontend
npm test
npm run coverage
npm run build
```

Open `backend/coverage.html` and `frontend/coverage/index.html` to inspect individual lines. The [coverage report](COVERAGE.md) summarizes the measured results and testing boundaries.
