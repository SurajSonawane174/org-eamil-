-- 1. Master Entities (Using Prefixed NanoIDs)
CREATE TABLE IF NOT EXISTS tickers (
    -- Example: 'TCK-8F2X9A'
    id VARCHAR(20) PRIMARY KEY, 
    symbol VARCHAR(20) UNIQUE NOT NULL
);

CREATE TABLE IF NOT EXISTS organizations (
    -- Example: 'ORG-M4V1L7'
    id VARCHAR(20) PRIMARY KEY, 
    name VARCHAR(255) UNIQUE NOT NULL
);


-- 2. Core Emails (Using Date-Based IDs)
CREATE TABLE IF NOT EXISTS emails (
    -- Example: '20260614-A7X9'
    id VARCHAR(50) PRIMARY KEY, 
    subject VARCHAR(512),
    user_email VARCHAR(255) NOT NULL,
    sender VARCHAR(255),
    receiver VARCHAR(1024),
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS email_payloads (
    email_id VARCHAR(50) PRIMARY KEY, 
    source TEXT,         
    signature TEXT,
    CONSTRAINT fk_email FOREIGN KEY (email_id) REFERENCES emails(id) ON DELETE CASCADE
);


-- 3. The Mapping Tables (Connecting the Strings)
CREATE TABLE IF NOT EXISTS email_tickers (
    email_id VARCHAR(50),      -- e.g., '20260614-A7X9'
    ticker_id VARCHAR(20),     -- e.g., 'TCK-8F2X9A'
    
    classification VARCHAR(20) NOT NULL, -- 'EXTRACTED' or 'ADDED'
    action_by VARCHAR(255), 
    
    PRIMARY KEY (email_id, ticker_id),
    CONSTRAINT fk_map_email FOREIGN KEY (email_id) REFERENCES emails(id) ON DELETE CASCADE,
    CONSTRAINT fk_map_ticker FOREIGN KEY (ticker_id) REFERENCES tickers(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS email_organizations (
    email_id VARCHAR(50),      -- e.g., '20260614-A7X9'
    org_id VARCHAR(20),        -- e.g., 'ORG-M4V1L7'
    
    classification VARCHAR(20) NOT NULL, -- 'EXTRACTED' or 'ADDED'
    action_by VARCHAR(255),
    
    PRIMARY KEY (email_id, org_id),
    CONSTRAINT fk_map_email_org FOREIGN KEY (email_id) REFERENCES emails(id) ON DELETE CASCADE,
    CONSTRAINT fk_map_org FOREIGN KEY (org_id) REFERENCES organizations(id) ON DELETE CASCADE
);




It is great that you are thinking about production scale and performance now. Designing with the future in mind saves a massive amount of technical debt down the road.

Looking at your schema, there are several significant architectural and performance bottlenecks that will emerge as this table grows to millions of rows in a production environment.

Here is a broad view of the potential performance issues and how to future-proof them:

1. The "List in a Column" Problem (Normalization)
Currently, orgs and tickers are stored as TEXT. This implies you are likely storing comma-separated values or stringified JSON (e.g., "AAPL, MSFT, GOOG").

The Issue: If you ever need to run a query like "Find all emails that mention the ticker AAPL," the database cannot use a standard index. It will have to perform a full table scan using a LIKE '%AAPL%' clause. As the table grows, this will become brutally slow and consume massive CPU/Memory resources.

The Fix: Normalize your database. Create separate tables for Emails, Organizations, and Tickers, and use join tables (many-to-many relationships) like email_tickers and email_orgs. This allows for lightning-fast, indexed lookups.

2. Missing Indexes
The only index on this table is the id primary key.

The Issue: In production, users will likely want to filter this history. If they search by user_email, date ranges (timestamp), or sender, the database has to scan every single row to find the matches.

The Fix: Add B-tree indexes to columns you plan to filter or sort by frequently. For example, creating an index on timestamp and user_email is almost always necessary for historical logs.

3. Database Engine Bottlenecks (The SQLite Factor)
The syntax AUTOINCREMENT strongly suggests you are using SQLite.

The Issue: SQLite is an incredible database, but it is a file-based system designed for local use or light web traffic. It locks the entire database file during write operations. If your organization processes a high volume of emails concurrently, write requests will queue up, lock each other out, and eventually time out or crash.

The Fix: For an enterprise production environment, you should migrate to a robust client-server relational database like PostgreSQL or MySQL.

4. Unbounded Table Growth
The table is named history, which implies it is an append-only log that will grow indefinitely.

The Issue: Queries naturally slow down as table size balloons into the gigabytes or terabytes. Backups take longer, and memory caches become less effective.

The Fix: Implement a data retention policy early. You can use table partitioning (e.g., chunking data by month/year) so the database only queries recent data, or you can build a cron job to archive older records to cold storage (like an AWS S3 bucket) after a certain period (e.g., 90 days).

5. Bloated Row Sizes
Columns like signature, source, and potentially subject can contain massive amounts of text.

The Issue: Relational databases store data in pages. If you have massive text blobs in every row, fewer rows fit on a page. This drastically increases the disk I/O required to read the table, even if you are only selecting small columns like user_email and timestamp.

The Fix: If the signature or full email source is rarely queried but just needed for occasional auditing, consider moving those massive text blobs to a separate email_bodies table or storing them in a NoSQL document store/cloud storage, keeping your main relational table lean and fast.

To help recommend the exact right database architecture for your needs, how do you anticipate your users or system querying this data in the future—will they frequently search for specific organizations and tickers, or mostly just load historical logs chronologically?