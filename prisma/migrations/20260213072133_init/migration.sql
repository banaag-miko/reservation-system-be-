-- CreateTable
CREATE TABLE "reservations" (
    "id" TEXT NOT NULL,
    "first_name" TEXT NOT NULL,
    "last_name" TEXT NOT NULL,
    "phone_number" TEXT NOT NULL,
    "reservation_time" TIMESTAMP(3) NOT NULL,
    "pin_code" TEXT NOT NULL,
    "pin_hash" TEXT NOT NULL,
    "confirmed" BOOLEAN NOT NULL DEFAULT false,
    "confirmed_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "reservations_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "reservations_pin_code_key" ON "reservations"("pin_code");

-- CreateIndex
CREATE INDEX "reservations_reservation_time_idx" ON "reservations"("reservation_time");

-- CreateIndex
CREATE INDEX "reservations_pin_code_idx" ON "reservations"("pin_code");

-- CreateIndex
CREATE INDEX "reservations_confirmed_idx" ON "reservations"("confirmed");
