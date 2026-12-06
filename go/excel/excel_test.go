package excel

import (
	"bytes"
	"testing"
	"time"

	"github.com/xuri/excelize/v2"
)

func TestBuildWorkbook_RendersSheetHeadersAndTypedCells(t *testing.T) {
	columns := []Column{
		{Header: "Unit", Kind: ColString, Width: 20},
		{Header: "Plate", Kind: ColText, Width: 15},
		{Header: "Year", Kind: ColInt, Width: 10},
		{Header: "Price", Kind: ColCurrency, Width: 18},
		{Header: "Date", Kind: ColDate, Width: 14},
		{Header: "Updated", Kind: ColDateTime, Width: 20},
	}
	sampleDate := time.Date(2026, 3, 15, 9, 30, 0, 0, time.UTC)
	rows := [][]any{
		{"Toyota Avanza", "B 1234 XYZ", 2023, 215000000, sampleDate, sampleDate},
	}

	raw, err := BuildWorkbook("Stock Units", columns, rows)
	if err != nil {
		t.Fatalf("BuildWorkbook() error = %v", err)
	}
	if len(raw) == 0 {
		t.Fatal("expected non-empty xlsx payload")
	}

	f, err := excelize.OpenReader(bytes.NewReader(raw))
	if err != nil {
		t.Fatalf("OpenReader() error = %v", err)
	}
	defer func() { _ = f.Close() }()

	if idx, err := f.GetSheetIndex("Stock Units"); err != nil || idx < 0 {
		t.Fatalf("expected sheet 'Stock Units' to exist, idx=%d err=%v", idx, err)
	}

	gotRows, err := f.GetRows("Stock Units")
	if err != nil {
		t.Fatalf("GetRows() error = %v", err)
	}
	if len(gotRows) != 2 {
		t.Fatalf("expected 2 rows (header + data), got %d", len(gotRows))
	}
	if gotRows[0][0] != "Unit" || gotRows[0][3] != "Price" {
		t.Fatalf("unexpected header row: %#v", gotRows[0])
	}
	if gotRows[1][0] != "Toyota Avanza" || gotRows[1][1] != "B 1234 XYZ" {
		t.Fatalf("unexpected data row: %#v", gotRows[1])
	}
}
