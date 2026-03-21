-- CreateEnum
CREATE TYPE "DeviceStatus" AS ENUM ('NORMAL', 'FASTBOOT', 'RECOVERY', 'OFFLINE');

-- CreateTable
CREATE TABLE "device" (
    "id" BIGSERIAL NOT NULL,
    "sn" TEXT NOT NULL,
    "executor" TEXT NOT NULL,
    "status" "DeviceStatus" NOT NULL DEFAULT 'NORMAL',
    "assetCode" TEXT NOT NULL,
    "deviceName" TEXT NOT NULL,
    "deviceModel" TEXT NOT NULL,
    "cpu" TEXT NOT NULL,
    "ram" TEXT NOT NULL,
    "rom" TEXT NOT NULL,
    "storageDevice" TEXT,
    "ohosVersion" TEXT,
    "internalVersion" TEXT,
    "batteryLevel" INTEGER NOT NULL DEFAULT 100,
    "remark" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "device_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "device_sn_key" ON "device"("sn");

-- CreateIndex
CREATE INDEX "device_sn_idx" ON "device"("sn");

-- CreateIndex
CREATE INDEX "device_executor_idx" ON "device"("executor");

-- CreateIndex
CREATE INDEX "device_status_idx" ON "device"("status");

-- CreateIndex
CREATE INDEX "device_deviceModel_idx" ON "device"("deviceModel");

-- CreateIndex
CREATE INDEX "device_cpu_idx" ON "device"("cpu");

-- CreateIndex
CREATE INDEX "device_ram_idx" ON "device"("ram");

-- CreateIndex
CREATE INDEX "device_rom_idx" ON "device"("rom");

-- CreateIndex
CREATE INDEX "device_storageDevice_idx" ON "device"("storageDevice");

-- CreateIndex
CREATE INDEX "device_internalVersion_idx" ON "device"("internalVersion");

-- CreateIndex
CREATE INDEX "device_remark_idx" ON "device"("remark");
