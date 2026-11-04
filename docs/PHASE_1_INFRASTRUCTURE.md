# HackForge — Phase 1: Dockerized Infrastructure Foundation

Welcome to the infrastructure foundation guide for **HackForge**. This document provides an in-depth, beginner-friendly explanation of how our local containerized ecosystem works, why each component was chosen, and how to operate it with confidence.

---

## 1. What is Docker?

In traditional software development, developers frequently encounter the *"it works on my machine"* problem:
- Developer A has MongoDB 5 installed locally on Ubuntu.
- Developer B has MongoDB 7 installed on macOS with Apple Silicon.
- The CI server runs a slightly different version with different default flags.

**Docker solves this problem via containerization**. A container packages up code, runtime, system libraries, configuration files, and dependencies into an isolated sandbox called a **container**. Containers run consistently on any machine with the Docker engine installed—whether it is a Mac, Linux laptop, or cloud virtual machine.

Unlike virtual machines (VMs) which emulate an entire operating system (with heavy CPU and RAM overhead), Docker containers share the host machine's OS kernel while running as isolated processes. This makes containers lightweight, lightning-fast to start (seconds, not minutes), and resource-efficient.

---

## 2. Docker Image vs. Container

A fundamental distinction every backend and DevOps engineer must master:

| Concept | Definition | Analogy | HackForge Example |
|---|---|---|---|
| **Image** | A read-only, immutable blueprint or template containing the OS layer, binaries, dependencies, and default configurations. | A blueprint of a house or an OOP Class. | `mongo:7.0`, `redis:7.2-alpine`, `apache/kafka:3.8.0` |
| **Container** | A live, running, stateful instance created from an Image. You can start, stop, restart, or delete containers. | An actual built house or an instantiated Object. | `hackforge-mongodb`, `hackforge-redis`, `hackforge-kafka` |

You can instantiate multiple containers from the exact same image (for example, running three distinct Redis containers on different ports).

---

## 3. Docker Compose & Why We Use It

When developing a microservices platform like HackForge, manually starting each service with `docker run` becomes tedious and error-prone:
```bash
# Tedious manual execution:
docker run -d --name mongo -p 27017:27017 -v mongo_data:/data/db mongo:7.0 ...
docker run -d --name redis -p 6379:6379 redis:7.2-alpine ...
docker run -d --name kafka -p 9092:9092 ...
```

**Docker Compose** is a declarative orchestration tool that allows us to define our entire multi-container infrastructure in a single YAML file: [`infrastructure/docker/docker-compose.yml`](file:///Users/AdityaRaj1/Desktop/HACKFORGE/infrastructure/docker/docker-compose.yml).

With Docker Compose:
- All service specifications (ports, environment variables, health checks, storage mounts, network connections) are documented in version control.
- You can spin up the entire ecosystem with a single command:
  ```bash
  docker compose -f infrastructure/docker/docker-compose.yml up -d
  ```
- You can shut down everything cleanly with `docker compose down`.

---

## 4. Docker Networking

Containers are isolated from each other by default. To allow our future microservices to talk to MongoDB, Redis, and Kafka, Docker creates virtual software-defined networks.

In HackForge, we defined a custom bridge network called `hackforge-network`:

```yaml
networks:
  hackforge-network:
    name: hackforge-network
    driver: bridge
```

### Why Containers Need Networking & Automatic DNS Resolution
Within a user-defined bridge network, Docker provides **embedded DNS resolution**:
- Containers address each other **by service name**, not by unstable IP addresses.
- An application container inside `hackforge-network` connects to Redis simply by using `redis:6379`.
- It connects to Kafka using `kafka:29092`.
- It connects to MongoDB using `mongodb:27017`.
- External traffic from your host computer (your browser, IDE, or terminal scripts) connects via published ports on `localhost` (e.g., `localhost:27017`, `localhost:6379`, `localhost:9092`).

---

## 5. Persistent Volumes

Containers are ephemeral by default. If a container crashes, is stopped, or is removed, any files written inside the container's writable layer are **permanently lost**.

To make databases viable in Docker, we use **Named Docker Volumes**:

```yaml
volumes:
  mongo_data:
    name: hackforge_mongo_data
  redis_data:
    name: hackforge_redis_data
  kafka_data:
    name: hackforge_kafka_data
```

### What Happens When a Container is Deleted?
- **Without Volumes:** When you run `docker rm -f hackforge-mongodb`, all your users, teams, and hackathon data vanish into thin air.
- **With Volumes:** The data files live outside the container on the host filesystem managed by Docker (`/var/lib/docker/volumes/...`). When you recreate or upgrade the MongoDB container, Docker mounts the existing volume back into `/data/db`. Your databases, collections, and indexes remain 100% intact!

---

## 6. MongoDB Container Configuration

MongoDB serves as the document store across all HackForge microservices (following the Database-per-Service pattern).

```yaml
mongodb:
  image: mongo:7.0
  container_name: hackforge-mongodb
  restart: unless-stopped
  environment:
    MONGO_INITDB_ROOT_USERNAME: ${MONGO_INITDB_ROOT_USERNAME:-hackforge_admin}
    MONGO_INITDB_ROOT_PASSWORD: ${MONGO_INITDB_ROOT_PASSWORD:-hackforge_secret_pass}
  ports:
    - "${MONGO_PORT:-27017}:27017"
  volumes:
    - mongo_data:/data/db
  networks:
    - hackforge-network
  healthcheck:
    test: ["CMD-SHELL", "mongosh -u $${MONGO_INITDB_ROOT_USERNAME:-hackforge_admin} -p $${MONGO_INITDB_ROOT_PASSWORD:-hackforge_secret_pass} --authenticationDatabase admin --eval 'db.runCommand(\"ping\").ok' --quiet | grep 1"]
    interval: 10s
    timeout: 5s
    retries: 5
    start_period: 10s
```

* **Image:** `mongo:7.0` (Official, stable release with modern `mongosh`).
* **Root Credentials:** Initialized dynamically from `.env` via `MONGO_INITDB_ROOT_USERNAME` and `MONGO_INITDB_ROOT_PASSWORD`.
* **Port Mapping:** `${MONGO_PORT:-27017}:27017` routes incoming traffic on host port 27017 to the container.
* **Volume:** `mongo_data:/data/db` binds MongoDB's internal storage path to `hackforge_mongo_data`.
* **Health Check:** Runs `mongosh` with root credentials to issue an internal `{ ping: 1 }` database command. If MongoDB returns `1`, the container is marked `healthy`.

---

## 7. Redis Container Configuration & Purpose

Redis is an in-memory data store with sub-millisecond read/write latency.

```yaml
redis:
  image: redis:7.2-alpine
  container_name: hackforge-redis
  restart: unless-stopped
  command: ["redis-server", "--requirepass", "${REDIS_PASSWORD:-hackforge_redis_pass}", "--appendonly", "yes"]
  ports:
    - "${REDIS_PORT:-6379}:6379"
  volumes:
    - redis_data:/data
  networks:
    - hackforge-network
  healthcheck:
    test: ["CMD-SHELL", "redis-cli -a $${REDIS_PASSWORD:-hackforge_redis_pass} ping | grep PONG"]
    interval: 10s
    timeout: 5s
    retries: 5
    start_period: 5s
```

### Why Redis in HackForge?
1. **Speed & Caching:** Hackathon listings and developer profiles can be cached in Redis to serve high-read traffic without hitting MongoDB every millisecond.
2. **Rate Limiting:** Prevents API abuse at the API Gateway by tracking IP request counts with Redis atomic increments (`INCR`) and automatic TTL expiration.
3. **Socket.IO Multi-Node Adapter:** When scaling `chat-service` horizontally across multiple containers, Redis Pub/Sub acts as the real-time message backplane connecting all chat nodes.
4. **Persistence (`--appendonly yes`):** By default, Redis is RAM-only. With AOF (Append-Only File) enabled, Redis logs every write operation to `redis_data:/data` so cached sessions survive container restarts.

---

## 8. Apache Kafka & KRaft Mode

Apache Kafka is a distributed event streaming platform used for asynchronous, decoupled communication between microservices.

```yaml
kafka:
  image: apache/kafka:3.8.0
  container_name: hackforge-kafka
  restart: unless-stopped
  ports:
    - "${KAFKA_PORT:-9092}:9092"
  environment:
    KAFKA_NODE_ID: 1
    KAFKA_PROCESS_ROLES: "broker,controller"
    KAFKA_CONTROLLER_QUORUM_VOTERS: "1@kafka:9093"
    KAFKA_LISTENERS: "PLAINTEXT://:29092,CONTROLLER://:9093,PLAINTEXT_HOST://:9092"
    KAFKA_ADVERTISED_LISTENERS: "PLAINTEXT://kafka:29092,PLAINTEXT_HOST://localhost:${KAFKA_PORT:-9092}"
    KAFKA_LISTENER_SECURITY_PROTOCOL_MAP: "CONTROLLER:PLAINTEXT,PLAINTEXT:PLAINTEXT,PLAINTEXT_HOST:PLAINTEXT"
    KAFKA_CONTROLLER_LISTENER_NAMES: "CONTROLLER"
    KAFKA_INTER_BROKER_LISTENER_NAME: "PLAINTEXT"
    KAFKA_OFFSETS_TOPIC_REPLICATION_FACTOR: 1
    KAFKA_GROUP_INITIAL_REBALANCE_DELAY_MS: 0
    KAFKA_TRANSACTION_STATE_LOG_MIN_ISR: 1
    KAFKA_TRANSACTION_STATE_LOG_REPLICATION_FACTOR: 1
    KAFKA_LOG_DIRS: "/var/lib/kafka/data"
    CLUSTER_ID: "${KAFKA_CLUSTER_ID:-4L622nShTUiAnsYh0ARBgQ}"
  volumes:
    - kafka_data:/var/lib/kafka/data
  networks:
    - hackforge-network
```

### What is KRaft Mode?
Historically, Apache Kafka required a separate consensus coordination system called **Apache ZooKeeper**. This meant running two separate heavyweight systems, managing two sets of configs, and debugging synchronization issues between ZooKeeper and Kafka.

**KRaft (Kafka Raft Metadata mode)** replaces ZooKeeper completely by embedding an event-driven consensus algorithm (based on Raft) directly inside Kafka.
* **Benefits:** Zero ZooKeeper overhead, faster metadata propagation, simpler deployment, and lower memory usage.

### Understanding Kafka Listeners: Dual-Listener Configuration
Notice that our Kafka configuration defines two separate listeners:
1. `PLAINTEXT://kafka:29092` (**Internal**): For other Docker containers inside `hackforge-network` (e.g., our upcoming Node.js microservices).
2. `PLAINTEXT_HOST://localhost:9092` (**External**): For tools running on the host laptop (e.g., local tests, terminal scripts, GUI viewers like Kafka UI).
3. `CONTROLLER://kafka:9093` (**Controller**): Private KRaft quorum communication.

Without dual listeners, Kafka clients on the host would receive the internal Docker hostname (`kafka:29092`) and fail to connect!

---

## 9. Environment Variables & Secrets: `.env.example` vs. `.env`

| File | Purpose | Source Control Status | Content |
|---|---|---|---|
| [`.env.example`](file:///Users/AdityaRaj1/Desktop/HACKFORGE/.env.example) | Public blueprint / template for the development team. | **Committed to Git** | Dummy placeholder keys, documentation, default ports. |
| `.env` | Active configuration file read by Docker Compose and Node.js. | **Ignored by Git (`.gitignore`)** | Real local credentials, passwords, JWT secrets. |

**The Golden Security Rule:** Never commit real secrets, private keys, or production passwords to version control. Anyone with read access to the Git history could compromise your infrastructure.

---

## 10. Health Checks and Container Readiness

In Docker, just because a container has status `Up` does **not** mean it is ready to handle traffic:
- When MongoDB boots, it spends 2 to 5 seconds allocating journals and initializing the storage engine before accepting client connections.
- When Kafka starts, it initializes the KRaft metadata log before opening listener ports.

If our backend microservices try to connect during those first 3 seconds, they crash immediately with `ECONNREFUSED`.

By adding explicit `healthcheck` blocks to our Compose file:
1. Docker continuously probes each container with real commands (`mongosh ping`, `redis-cli ping`, `kafka-broker-api-versions.sh`).
2. Compose marks the container as `(health: starting)` until the probe succeeds.
3. Once healthy, status transitions to `(healthy)`.
4. In Phase 2, our microservices can declare `depends_on: { mongodb: { condition: service_healthy } }`, guaranteeing services never boot before their database is fully ready!

---

## 11. Infrastructure Operating Commands

All commands should be executed from the project root `/Users/AdityaRaj1/Desktop/HACKFORGE`:

### A. Lifecycle Management
```bash
# Start all infrastructure in the background:
docker compose -f infrastructure/docker/docker-compose.yml --env-file .env up -d

# Check real-time container status and health:
docker compose -f infrastructure/docker/docker-compose.yml ps

# View unified streaming logs:
docker compose -f infrastructure/docker/docker-compose.yml logs -f

# View logs for a specific service:
docker compose -f infrastructure/docker/docker-compose.yml logs -f mongodb
docker compose -f infrastructure/docker/docker-compose.yml logs -f redis
docker compose -f infrastructure/docker/docker-compose.yml logs -f kafka

# Stop containers without deleting data:
docker compose -f infrastructure/docker/docker-compose.yml stop

# Resume stopped containers:
docker compose -f infrastructure/docker/docker-compose.yml start

# Restart all containers:
docker compose -f infrastructure/docker/docker-compose.yml restart

# Shut down and remove containers + network (Preserves volumes):
docker compose -f infrastructure/docker/docker-compose.yml down

# DANGER: Shut down and DELETE ALL DATA VOLUMES:
# docker compose -f infrastructure/docker/docker-compose.yml down -v
```

### B. Interactive Diagnostics & CLI Connections
```bash
# Connect to MongoDB Shell:
docker exec -it hackforge-mongodb mongosh -u hackforge_admin -p hackforge_secret_pass --authenticationDatabase admin

# Connect to Redis CLI:
docker exec -it hackforge-redis redis-cli -a hackforge_redis_pass

# Create a Kafka topic:
docker exec -it hackforge-kafka /opt/kafka/bin/kafka-topics.sh --bootstrap-server localhost:9092 --create --topic my-topic --partitions 1 --replication-factor 1

# List all Kafka topics:
docker exec -it hackforge-kafka /opt/kafka/bin/kafka-topics.sh --bootstrap-server localhost:9092 --list

# Produce messages to a Kafka topic interactively:
docker exec -it hackforge-kafka /opt/kafka/bin/kafka-console-producer.sh --bootstrap-server localhost:9092 --topic my-topic

# Consume messages from a Kafka topic:
docker exec -it hackforge-kafka /opt/kafka/bin/kafka-console-consumer.sh --bootstrap-server localhost:9092 --topic my-topic --from-beginning
```

---

## 12. Local Development vs. Production Differences

| Dimension | Local Development (Phase 1) | Production Architecture |
|---|---|---|
| **Topology** | Single-node instances on one machine. | Multi-node replicated clusters across Availability Zones. |
| **MongoDB** | Standalone MongoDB instance with multiple logical databases. | MongoDB Replica Set (Primary + Secondary + Arbiter) or Atlas Managed Cluster with automated failover. |
| **Redis** | Single Redis instance with AOF persistence. | Redis Sentinel or Redis Cluster with primary-replica replication and read-splitting. |
| **Kafka** | Single broker (`KAFKA_NODE_ID: 1`, replication factor 1). | Multi-broker cluster (minimum 3 brokers) with partition replication factor 3 and `min.insync.replicas: 2`. |
| **Security** | Plaintext listeners, development passwords in `.env`. | TLS/mTLS encryption for in-transit communication, SASL/SCRAM authentication, secrets managed by HashiCorp Vault or AWS Secrets Manager. |
| **Orchestration** | Docker Compose on local laptop. | Kubernetes (EKS/GKE) or Amazon ECS with rolling updates and auto-scaling. |

> **Important Reminder:** Never claim production-grade high availability from a single-node setup. If your laptop loses power, a single node stops. True production reliability comes from replication, automated failover, and geographic redundancy.

---

## 13. Common Errors and Troubleshooting

### 1. `Cannot connect to the Docker daemon at unix:///...`
* **Cause:** Docker Desktop is not running.
* **Fix:** Launch Docker Desktop via macOS Spotlight or run `open -a Docker` and wait 15 seconds.

### 2. `Bind for 0.0.0.0:27017 failed: port is already allocated`
* **Cause:** A local native MongoDB service or another container is already using port 27017.
* **Fix:** Stop the native service (`brew services stop mongodb-community`) or change `MONGO_PORT=27018` in your `.env`.

### 3. Kafka Connection Refused (`ECONNREFUSED localhost:9092`)
* **Cause:** Kafka is still initializing KRaft metadata or advertised listeners are misconfigured.
* **Fix:** Check `docker logs hackforge-kafka`. Verify that `KAFKA_ADVERTISED_LISTENERS` matches the hostname your client is using (`localhost:9092` for host tools, `kafka:29092` for containers).

### 4. `NOAUTH Authentication required` in Redis
* **Cause:** A client connected without providing the required password.
* **Fix:** Supply the password configured in `REDIS_PASSWORD` (e.g., `redis-cli -a hackforge_redis_pass`).

---

## 14. What We Will Implement in Phase 2

Now that our database, cache, and event broker are running and healthy, we will move to **Phase 2: API Gateway & Microservice Skeletons**:
1. Initialize standard Node.js ES Modules packages across all microservices and the API Gateway.
2. Build the **API Gateway** using Express and reverse proxy middleware (`http-proxy-middleware`) to route incoming requests.
3. Configure standardized microservice architectures (`src/config/`, `src/controllers/`, `src/routes/`).
4. Implement `/health` check endpoints on every service that verify active connections to MongoDB, Redis, and Kafka before reporting status.
