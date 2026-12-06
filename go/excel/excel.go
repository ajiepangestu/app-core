package excel

import (
	"fmt"
	"strings"
	"time"

	"github.com/xuri/excelize/v2"
)

const XLSXContentType = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"

type ColumnKind int

const (
	ColString ColumnKind = iota
	ColText
	ColInt
	ColCurrency
	ColDate
	ColDateTime
)

type Column struct {
	Header string
	Kind   ColumnKind
	Width  float64
}

func BuildWorkbook(sheetName string, columns []Column, rows [][]any) ([]byte, error) {
	f := excelize.NewFile()
	defer func() {
		_ = f.Close()
	}()

	defaultSheet := f.GetSheetName(0)
	if defaultSheet != sheetName {
		if err := f.SetSheetName(defaultSheet, sheetName); err != nil {
			return nil, fmt.Errorf("rename sheet: %w", err)
		}
	}

	headerStyle, err := f.NewStyle(&excelize.Style{
		Font: &excelize.Font{
			Family: "Arial",
			Size:   10,
			Bold:   true,
			Color:  "FFFFFF",
		},
		Fill: excelize.Fill{
			Type:    "pattern",
			Color:   []string{"1F4E78"},
			Pattern: 1,
		},
		Alignment: &excelize.Alignment{
			Horizontal: "center",
			Vertical:   "center",
			WrapText:   true,
		},
		Border: []excelize.Border{
			{Type: "left", Color: "D9D9D9", Style: 1},
			{Type: "right", Color: "D9D9D9", Style: 1},
			{Type: "top", Color: "D9D9D9", Style: 1},
			{Type: "bottom", Color: "D9D9D9", Style: 1},
		},
	})
	if err != nil {
		return nil, fmt.Errorf("create header style: %w", err)
	}

	cellBorders := []excelize.Border{
		{Type: "left", Color: "D9D9D9", Style: 1},
		{Type: "right", Color: "D9D9D9", Style: 1},
		{Type: "top", Color: "D9D9D9", Style: 1},
		{Type: "bottom", Color: "D9D9D9", Style: 1},
	}

	styleByKind := make(map[ColumnKind]int)
	createKindStyle := func(kind ColumnKind) (int, error) {
		style := &excelize.Style{
			Font:   &excelize.Font{Family: "Arial", Size: 10},
			Border: cellBorders,
			Alignment: &excelize.Alignment{
				Vertical: "center",
			},
		}
		switch kind {
		case ColText:
			style.NumFmt = 49 // @
		case ColInt:
			style.NumFmt = 3 // #,##0
			style.Alignment.Horizontal = "right"
		case ColCurrency:
			customFmt := `#,##0;(#,##0);"-"`
			style.CustomNumFmt = &customFmt
			style.Alignment.Horizontal = "right"
		case ColDate:
			customFmt := "yyyy-mm-dd"
			style.CustomNumFmt = &customFmt
			style.Alignment.Horizontal = "center"
		case ColDateTime:
			customFmt := "yyyy-mm-dd hh:mm"
			style.CustomNumFmt = &customFmt
			style.Alignment.Horizontal = "center"
		}
		return f.NewStyle(style)
	}

	for _, col := range columns {
		if _, ok := styleByKind[col.Kind]; ok {
			continue
		}
		sID, err := createKindStyle(col.Kind)
		if err != nil {
			return nil, fmt.Errorf("create cell style: %w", err)
		}
		styleByKind[col.Kind] = sID
	}

	maxWidths := make([]float64, len(columns))
	for colIdx, col := range columns {
		cellRef, err := excelize.CoordinatesToCellName(colIdx+1, 1)
		if err != nil {
			return nil, err
		}
		if err := f.SetCellValue(sheetName, cellRef, col.Header); err != nil {
			return nil, err
		}
		if err := f.SetCellStyle(sheetName, cellRef, cellRef, headerStyle); err != nil {
			return nil, err
		}
		maxWidths[colIdx] = float64(len(col.Header)) + 4
		if col.Width > maxWidths[colIdx] {
			maxWidths[colIdx] = col.Width
		}
	}
	if err := f.SetRowHeight(sheetName, 1, 26); err != nil {
		return nil, err
	}

	for rowIdx, row := range rows {
		excelRow := rowIdx + 2
		for colIdx, col := range columns {
			cellRef, err := excelize.CoordinatesToCellName(colIdx+1, excelRow)
			if err != nil {
				return nil, err
			}
			var val any
			if colIdx < len(row) {
				val = row[colIdx]
			}
			if val != nil {
				if err := f.SetCellValue(sheetName, cellRef, val); err != nil {
					return nil, err
				}
				var displayLen float64
				switch v := val.(type) {
				case time.Time:
					displayLen = 16
				case float64:
					displayLen = float64(len(fmt.Sprintf("%.0f", v))) + 4
				case int:
					displayLen = float64(len(fmt.Sprintf("%d", v))) + 2
				case string:
					displayLen = float64(len(strings.TrimSpace(v))) + 2
				}
				if displayLen > maxWidths[colIdx] {
					maxWidths[colIdx] = displayLen
				}
			}
			if sID, ok := styleByKind[col.Kind]; ok {
				if err := f.SetCellStyle(sheetName, cellRef, cellRef, sID); err != nil {
					return nil, err
				}
			}
		}
	}

	for colIdx := range columns {
		colName, err := excelize.ColumnNumberToName(colIdx + 1)
		if err != nil {
			return nil, err
		}
		w := maxWidths[colIdx]
		if w < 10 {
			w = 10
		}
		if w > 40 {
			w = 40
		}
		if err := f.SetColWidth(sheetName, colName, colName, w); err != nil {
			return nil, err
		}
	}

	if err := f.SetPanes(sheetName, &excelize.Panes{
		Freeze:      true,
		YSplit:      1,
		TopLeftCell: "A2",
		ActivePane:  "bottomLeft",
	}); err != nil {
		return nil, err
	}

	if len(columns) > 0 {
		lastCol, err := excelize.ColumnNumberToName(len(columns))
		if err != nil {
			return nil, err
		}
		lastRow := len(rows) + 1
		if err := f.AutoFilter(sheetName, fmt.Sprintf("A1:%s%d", lastCol, lastRow), nil); err != nil {
			return nil, err
		}
	}

	buf, err := f.WriteToBuffer()
	if err != nil {
		return nil, fmt.Errorf("write excel buffer: %w", err)
	}
	return buf.Bytes(), nil
}

// WriteStyledSheet generates a styled single-sheet XLSX workbook with auto-sized columns.
func WriteStyledSheet(sheetName string, headers []string, rows [][]any) ([]byte, error) {
	f := excelize.NewFile()
	defer func() { _ = f.Close() }()

	defaultSheet := f.GetSheetName(0)
	if sheetName != "" && sheetName != defaultSheet {
		_ = f.SetSheetName(defaultSheet, sheetName)
	}
	if sheetName == "" {
		sheetName = defaultSheet
	}

	headerStyle, err := f.NewStyle(&excelize.Style{
		Font:      &excelize.Font{Bold: true, Color: "FFFFFF"},
		Fill:      excelize.Fill{Type: "pattern", Color: []string{"1A3A5C"}, Pattern: 1},
		Alignment: &excelize.Alignment{Horizontal: "center", Vertical: "center"},
		Border: []excelize.Border{
			{Type: "left", Color: "CBD5E1", Style: 1},
			{Type: "right", Color: "CBD5E1", Style: 1},
			{Type: "top", Color: "CBD5E1", Style: 1},
			{Type: "bottom", Color: "CBD5E1", Style: 1},
		},
	})
	if err != nil {
		return nil, err
	}

	cellStyle, err := f.NewStyle(&excelize.Style{
		Border: []excelize.Border{
			{Type: "left", Color: "E2E8F0", Style: 1},
			{Type: "right", Color: "E2E8F0", Style: 1},
			{Type: "top", Color: "E2E8F0", Style: 1},
			{Type: "bottom", Color: "E2E8F0", Style: 1},
		},
	})
	if err != nil {
		return nil, err
	}

	colWidths := make([]int, len(headers))
	for cIdx, h := range headers {
		cell, _ := excelize.CoordinatesToCellName(cIdx+1, 1)
		_ = f.SetCellValue(sheetName, cell, h)
		_ = f.SetCellStyle(sheetName, cell, cell, headerStyle)
		colWidths[cIdx] = len(h) + 4
	}
	_ = f.SetRowHeight(sheetName, 1, 24)

	for rIdx, row := range rows {
		rowNum := rIdx + 2
		for cIdx, val := range row {
			if cIdx >= len(headers) {
				break
			}
			cell, _ := excelize.CoordinatesToCellName(cIdx+1, rowNum)
			_ = f.SetCellValue(sheetName, cell, val)
			_ = f.SetCellStyle(sheetName, cell, cell, cellStyle)
			if s := fmt.Sprint(val); len(s)+3 > colWidths[cIdx] {
				colWidths[cIdx] = min(len(s)+3, 45)
			}
		}
	}

	for cIdx, w := range colWidths {
		colName, _ := excelize.ColumnNumberToName(cIdx + 1)
		_ = f.SetColWidth(sheetName, colName, colName, float64(w))
	}

	buf, err := f.WriteToBuffer()
	if err != nil {
		return nil, err
	}
	return buf.Bytes(), nil
}
