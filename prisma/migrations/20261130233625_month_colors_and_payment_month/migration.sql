-- AlterTable
ALTER TABLE "payment" ADD COLUMN     "forMonth" TEXT;

-- CreateTable
CREATE TABLE "patient_month_color" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "month" TEXT NOT NULL,
    "color" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "patient_month_color_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "patient_month_color_userId_patientId_idx" ON "patient_month_color"("userId", "patientId");

-- CreateIndex
CREATE UNIQUE INDEX "patient_month_color_patientId_month_key" ON "patient_month_color"("patientId", "month");

-- AddForeignKey
ALTER TABLE "patient_month_color" ADD CONSTRAINT "patient_month_color_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "patient_month_color" ADD CONSTRAINT "patient_month_color_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "patient"("id") ON DELETE CASCADE ON UPDATE CASCADE;
