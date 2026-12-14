-- Shared inspection watchlist. Safe to run again.
CREATE SCHEMA IF NOT EXISTS analytics;

CREATE TABLE IF NOT EXISTS analytics.watchlist (
    -- metric-year-latitude-longitude: the same place is saved only once
    id                text PRIMARY KEY,
    metric            text NOT NULL,
    baseline_year     integer NOT NULL,
    year              integer NOT NULL,
    latitude          double precision NOT NULL,
    longitude         double precision NOT NULL,
    change            double precision,
    status            text NOT NULL,
    severity          text NOT NULL,
    inspection_status text NOT NULL DEFAULT 'Open'
        CHECK (inspection_status IN ('Open', 'Monitoring', 'Closed')),
    note              text NOT NULL DEFAULT '',
    lease_ref         text,
    created_by        text NOT NULL DEFAULT 'admin',
    created_at        timestamptz NOT NULL DEFAULT now(),
    updated_at        timestamptz NOT NULL DEFAULT now()
);
