package database

import "strings"

// EscapeLike escapes LIKE wildcard characters (%, _) and the escape character
// itself so user-supplied search terms match literally. Postgres treats the
// backslash as the default LIKE escape character.
func EscapeLike(value string) string {
	replacer := strings.NewReplacer(`\`, `\\`, `%`, `\%`, `_`, `\_`)
	return replacer.Replace(value)
}
