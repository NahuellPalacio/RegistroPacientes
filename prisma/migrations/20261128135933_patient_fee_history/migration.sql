-- CreateTable
CREATE TABLE "patient_fee" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "fee" INTEGER NOT NULL,
    "validFrom" DATE NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "patient_fee_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "patient_fee_userId_patientId_idx" ON "patient_fee"("userId", "patientId");

-- CreateIndex
CREATE UNIQUE INDEX "patient_fee_patientId_validFrom_key" ON "patient_fee"("patientId", "validFrom");

-- AddForeignKey
ALTER TABLE "patient_fee" ADD CONSTRAINT "patient_fee_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "patient_fee" ADD CONSTRAINT "patient_fee_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "patient"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Backfill: cada paciente existente arranca su historial con su valor actual.
-- Como fecha se toma la primera sesión cobrada a ese valor o, si no hay,
-- el día en que se cargó el paciente.
INSERT INTO "patient_fee" ("id", "userId", "patientId", "fee", "validFrom")
SELECT
    gen_random_uuid()::text,
    p."userId",
    p."id",
    p."sessionFee",
    COALESCE(
        (SELECT MIN(a."date") FROM "appointment" a WHERE a."patientId" = p."id" AND a."fee" = p."sessionFee"),
        p."createdAt"::date
    )
FROM "patient" p;
