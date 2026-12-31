package main

import (
	"errors"
	"math"
)

// Pointers distinguish a missing or null operand from the number zero.
type calculation struct {
	Operation string   `json:"operation"`
	A         *float64 `json:"a"`
	B         *float64 `json:"b"`
}

func (c calculation) evaluate() (float64, error) {
	if c.A == nil {
		return 0, errors.New("Enter a number for a.")
	}
	switch c.Operation {
	case "sqrt", "percent":
		if c.B != nil {
			return 0, errors.New("This operation takes only one number.")
		}
	case "add", "subtract", "multiply", "divide", "power":
		if c.B == nil {
			return 0, errors.New("Enter a number for b.")
		}
	default:
		return 0, errors.New("Unknown operation.")
	}

	a := *c.A
	var result float64
	switch c.Operation {
	case "add":
		result = a + *c.B
	case "subtract":
		result = a - *c.B
	case "multiply":
		result = a * *c.B
	case "divide":
		if *c.B == 0 {
			return 0, errors.New("Cannot divide by zero.")
		}
		result = a / *c.B
	case "power":
		if a == 0 && *c.B < 0 {
			return 0, errors.New("Zero cannot have a negative exponent.")
		}
		result = math.Pow(a, *c.B)
	case "sqrt":
		if a < 0 {
			return 0, errors.New("Square root needs a non-negative number.")
		}
		result = math.Sqrt(a)
	case "percent":
		result = a / 100
	}

	switch {
	case math.IsNaN(result):
		return 0, errors.New("The result is not a real number.")
	case math.IsInf(result, 0):
		return 0, errors.New("Result is too large.")
	}
	return result, nil
}
