-- CreateTable
CREATE TABLE "nodes" (
    "id" BIGSERIAL NOT NULL,
    "hostname" TEXT NOT NULL,
    "ip_address" TEXT NOT NULL,
    "description" TEXT,
    "last_heartbeat" TIMESTAMP(3),
    "created_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    
    -- SSH connection info
    "ssh_username" TEXT,
    "ssh_password" TEXT,
    "ssh_port" INTEGER NOT NULL DEFAULT 22,
    
    -- System info
    "os_type" TEXT,
    
    -- Docker config
    "is_docker" BOOLEAN NOT NULL DEFAULT false,
    "docker_container_name" TEXT,
    
    -- Enabled status
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    
    -- Stats for load calculation
    "total_cpu_cores" INTEGER,
    "total_memory_bytes" BIGINT,
    "total_storage_bytes" BIGINT,
    
    -- Load score (0-100, higher means lower load)
    "load_score" INTEGER DEFAULT 0,
    
    -- Real-time stats
    "cpu_usage_percent" DOUBLE PRECISION,
    "used_memory_bytes" BIGINT,
    "used_storage_bytes" BIGINT,
    
    -- Worker configuration
    "is_worker_enabled" BOOLEAN NOT NULL DEFAULT true,
    "max_concurrent_devices" INTEGER NOT NULL DEFAULT 4,
    "current_device_count" INTEGER NOT NULL DEFAULT 0,
    
    -- Node type
    "is_master_node" BOOLEAN NOT NULL DEFAULT false,
    "master_ip" TEXT,

    CONSTRAINT "nodes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "node_load_history" (
    "id" BIGSERIAL NOT NULL,
    "nodeId" BIGINT NOT NULL,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "cpu_usage_percent" DOUBLE PRECISION NOT NULL,
    "memory_usage_percent" DOUBLE PRECISION NOT NULL,
    "storage_usage_percent" DOUBLE PRECISION NOT NULL,
    "cpu_cores" INTEGER NOT NULL,
    "memory_used_bytes" BIGINT NOT NULL,
    "memory_total_bytes" BIGINT NOT NULL,
    "storage_used_bytes" BIGINT NOT NULL,
    "storage_total_bytes" BIGINT NOT NULL,

    CONSTRAINT "node_load_history_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "nodes_hostname_idx" ON "nodes"("hostname");

-- CreateIndex
CREATE INDEX "nodes_ip_address_idx" ON "nodes"("ip_address");

-- CreateIndex
CREATE INDEX "nodes_last_heartbeat_idx" ON "nodes"("last_heartbeat");

-- CreateIndex
CREATE INDEX "nodes_created_by_idx" ON "nodes"("created_by");

-- CreateIndex
CREATE INDEX "nodes_load_score_idx" ON "nodes"("load_score");

-- CreateIndex
CREATE INDEX "nodes_is_worker_enabled_idx" ON "nodes"("is_worker_enabled");

-- CreateIndex
CREATE INDEX "node_load_history_nodeId_idx" ON "node_load_history"("nodeId");

-- CreateIndex
CREATE INDEX "node_load_history_timestamp_idx" ON "node_load_history"("timestamp");

-- AddForeignKey
ALTER TABLE "nodes" ADD CONSTRAINT "nodes_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "User"("email") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "node_load_history" ADD CONSTRAINT "node_load_history_nodeId_fkey" FOREIGN KEY ("nodeId") REFERENCES "nodes"("id") ON DELETE CASCADE ON UPDATE CASCADE;