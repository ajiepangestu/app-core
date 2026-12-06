package database

import (
	"context"
	"fmt"
	"time"

	"gorm.io/driver/postgres"
	"gorm.io/gorm"
	"gorm.io/gorm/logger"
)

func OpenGORM(databaseURL string) (*gorm.DB, error) {
	var db *gorm.DB
	var lastErr error
	maxAttempts := 15

	for attempt := 1; attempt <= maxAttempts; attempt++ {
		db, lastErr = gorm.Open(postgres.Open(databaseURL), &gorm.Config{
			Logger: logger.Default.LogMode(logger.Warn),
		})
		if lastErr == nil {
			sqlDB, err := db.DB()
			if err == nil {
				sqlDB.SetMaxOpenConns(50)
				sqlDB.SetMaxIdleConns(15)
				sqlDB.SetConnMaxLifetime(30 * time.Minute)
				sqlDB.SetConnMaxIdleTime(5 * time.Minute)

				ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
				lastErr = sqlDB.PingContext(ctx)
				cancel()
				if lastErr == nil {
					return db, nil
				}
			} else {
				lastErr = err
			}
		}

		if attempt < maxAttempts {
			time.Sleep(2 * time.Second)
		}
	}

	return nil, fmt.Errorf("open gorm failed after %d attempts: %w", maxAttempts, lastErr)
}
