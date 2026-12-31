package main

import (
	"math"
	"testing"
)

func number(n float64) *float64 { return &n }

func TestEvaluate(t *testing.T) {
	tests := []struct {
		name string
		in   calculation
		want float64
	}{
		{"zero is valid", calculation{"add", number(0), number(5)}, 5},
		{"fractions", calculation{"add", number(0.1), number(0.2)}, 0.3},
		{"operand order", calculation{"subtract", number(2), number(7)}, -5},
		{"negative product", calculation{"multiply", number(-4), number(3.5)}, -14},
		{"division", calculation{"divide", number(5), number(2)}, 2.5},
		{"negative exponent", calculation{"power", number(2), number(-3)}, 0.125},
		{"zero to zero", calculation{"power", number(0), number(0)}, 1},
		{"square root", calculation{"sqrt", number(2), nil}, math.Sqrt2},
		{"percentage", calculation{"percent", number(-12.5), nil}, -0.125},
	}
	for _, tc := range tests {
		t.Run(tc.name, func(t *testing.T) {
			got, err := tc.in.evaluate()
			if err != nil || math.IsNaN(got) || math.Abs(got-tc.want) > 1e-14 {
				t.Fatalf("got %v, %v; want %v", got, err, tc.want)
			}
		})
	}
}

func TestRejectInvalidCalculation(t *testing.T) {
	for name, input := range map[string]calculation{
		"no a":           {"sqrt", nil, nil},
		"no b":           {"add", number(2), nil},
		"extra operand":  {"percent", number(20), number(1)},
		"unknown":        {"log", number(2), nil},
		"zero divisor":   {"divide", number(2), number(0)},
		"negative root":  {"sqrt", number(-1), nil},
		"non-real power": {"power", number(-3), number(0.5)},
		"zero inverse":   {"power", number(0), number(-1)},
		"overflow":       {"multiply", number(math.MaxFloat64), number(2)},
	} {
		t.Run(name, func(t *testing.T) {
			if _, err := input.evaluate(); err == nil {
				t.Fatal("expected an error")
			}
		})
	}
}
