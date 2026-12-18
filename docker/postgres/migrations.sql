-- ============================================================
-- Abipesca - Unified Database Migration Script
-- Creates the NNews and Bazzuca tables (legacy services).
-- Auth tables are owned by the abipesca-api (EF Core migrations).
-- ============================================================

-- ============================================================
-- NNews Tables
-- ============================================================

CREATE SEQUENCE IF NOT EXISTS article_id_seq;
CREATE SEQUENCE IF NOT EXISTS category_id_seq;
CREATE SEQUENCE IF NOT EXISTS tag_id_seq;

CREATE TABLE IF NOT EXISTS categories (
    category_id BIGINT NOT NULL DEFAULT nextval('category_id_seq'),
    parent_id BIGINT,
    created_at TIMESTAMP WITHOUT TIME ZONE NOT NULL,
    updated_at TIMESTAMP WITHOUT TIME ZONE NOT NULL,
    title VARCHAR(240) NOT NULL,
    CONSTRAINT categories_pkey PRIMARY KEY (category_id),
    CONSTRAINT fk_category_parent FOREIGN KEY (parent_id) REFERENCES categories (category_id)
);

CREATE TABLE IF NOT EXISTS tags (
    tag_id BIGINT NOT NULL DEFAULT nextval('tag_id_seq'),
    slug VARCHAR(120) NOT NULL,
    title VARCHAR(120) NOT NULL,
    CONSTRAINT tags_pkey PRIMARY KEY (tag_id)
);

CREATE TABLE IF NOT EXISTS articles (
    article_id BIGINT NOT NULL DEFAULT nextval('article_id_seq'),
    category_id BIGINT NOT NULL,
    author_id BIGINT,
    date_at TIMESTAMP WITHOUT TIME ZONE NOT NULL,
    created_at TIMESTAMP WITHOUT TIME ZONE NOT NULL,
    updated_at TIMESTAMP WITHOUT TIME ZONE NOT NULL,
    image_name VARCHAR(560),
    title VARCHAR(255) NOT NULL,
    content TEXT NOT NULL,
    status INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT articles_pkey PRIMARY KEY (article_id),
    CONSTRAINT fk_article_category FOREIGN KEY (category_id) REFERENCES categories (category_id)
);

CREATE TABLE IF NOT EXISTS article_tags (
    article_id BIGINT NOT NULL,
    tag_id BIGINT NOT NULL,
    CONSTRAINT article_tags_pkey PRIMARY KEY (article_id, tag_id),
    CONSTRAINT fk_article_tag_article FOREIGN KEY (article_id) REFERENCES articles (article_id),
    CONSTRAINT fk_article_tag_tag FOREIGN KEY (tag_id) REFERENCES tags (tag_id)
);

CREATE TABLE IF NOT EXISTS article_roles (
    article_id BIGINT NOT NULL,
    slug VARCHAR(80) NOT NULL,
    name VARCHAR(80),
    CONSTRAINT article_roles_pkey PRIMARY KEY (article_id, slug),
    CONSTRAINT fk_article_role_article FOREIGN KEY (article_id) REFERENCES articles (article_id)
);

-- ============================================================
-- Bazzuca Tables
-- ============================================================

CREATE TABLE IF NOT EXISTS clients (
    client_id BIGSERIAL,
    user_id BIGINT NOT NULL,
    name VARCHAR(80) NOT NULL,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    CONSTRAINT clients_pkey PRIMARY KEY (client_id)
);

CREATE TABLE IF NOT EXISTS social_networks (
    network_id BIGSERIAL,
    client_id BIGINT NOT NULL,
    network_key INTEGER NOT NULL,
    url VARCHAR(180) NOT NULL,
    "user" VARCHAR(255),
    password VARCHAR(255),
    active BOOLEAN NOT NULL DEFAULT TRUE,
    access_token VARCHAR(255),
    access_secret VARCHAR(255),
    CONSTRAINT social_networks_pkey PRIMARY KEY (network_id),
    CONSTRAINT fk_client_social_network FOREIGN KEY (client_id) REFERENCES clients (client_id)
);

CREATE TABLE IF NOT EXISTS posts (
    post_id BIGSERIAL,
    network_id BIGINT NOT NULL,
    client_id BIGINT NOT NULL,
    schedule_date TIMESTAMP WITHOUT TIME ZONE NOT NULL,
    post_type INTEGER NOT NULL,
    s3_key VARCHAR(255) NOT NULL,
    title VARCHAR(80) NOT NULL,
    status INTEGER NOT NULL DEFAULT 1,
    description TEXT NOT NULL,
    CONSTRAINT posts_pkey PRIMARY KEY (post_id),
    CONSTRAINT fk_client_post FOREIGN KEY (client_id) REFERENCES clients (client_id),
    CONSTRAINT fk_network_post FOREIGN KEY (network_id) REFERENCES social_networks (network_id)
);
