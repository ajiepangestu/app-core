package database

import "gorm.io/gorm"

// FindPage fetches one page of rows using LIMIT + 1 to determine hasMore without running COUNT(*).
// Pass limit <= 0 only for explicit unpaginated operations such as exports.
func FindPage[T any](
	query *gorm.DB,
	destination *[]T,
	order string,
	limit int,
	offset int,
) (bool, error) {
	if limit > 0 {
		query = query.Limit(limit + 1)
	}
	if offset > 0 {
		query = query.Offset(offset)
	}
	if order != "" {
		query = query.Order(order)
	}
	if err := query.Find(destination).Error; err != nil {
		return false, err
	}
	if limit > 0 && len(*destination) > limit {
		*destination = (*destination)[:limit]
		return true, nil
	}
	return false, nil
}
