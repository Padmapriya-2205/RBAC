BEGIN;

DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM users WHERE name IS NULL) THEN
        RAISE EXCEPTION 'Cannot apply RBAC migration: users.name contains NULL values';
    END IF;
    IF EXISTS (SELECT 1 FROM roles WHERE name IS NULL) THEN
        RAISE EXCEPTION 'Cannot apply RBAC migration: roles.name contains NULL values';
    END IF;
    IF EXISTS (SELECT 1 FROM modules WHERE name IS NULL) THEN
        RAISE EXCEPTION 'Cannot apply RBAC migration: modules.name contains NULL values';
    END IF;
    IF EXISTS (SELECT 1 FROM user_roles WHERE user_id IS NULL OR role_id IS NULL) THEN
        RAISE EXCEPTION 'Cannot apply RBAC migration: user_roles contains NULL foreign keys';
    END IF;
    IF EXISTS (SELECT 1 FROM permissions WHERE role_id IS NULL OR module_id IS NULL) THEN
        RAISE EXCEPTION 'Cannot apply RBAC migration: permissions contains NULL foreign keys';
    END IF;
    IF EXISTS (
        SELECT 1 FROM user_roles
        GROUP BY user_id, role_id
        HAVING COUNT(*) > 1
    ) THEN
        RAISE EXCEPTION 'Cannot apply RBAC migration: duplicate user-role assignments exist';
    END IF;
    IF EXISTS (
        SELECT 1 FROM permissions
        GROUP BY role_id, module_id
        HAVING COUNT(*) > 1
    ) THEN
        RAISE EXCEPTION 'Cannot apply RBAC migration: duplicate role-module permissions exist';
    END IF;
    IF EXISTS (
        SELECT 1 FROM roles
        GROUP BY lower(btrim(name))
        HAVING COUNT(*) > 1
    ) THEN
        RAISE EXCEPTION 'Cannot apply RBAC migration: role names duplicate ignoring case/outer spaces';
    END IF;
    IF EXISTS (
        SELECT 1 FROM modules
        GROUP BY lower(btrim(name))
        HAVING COUNT(*) > 1
    ) THEN
        RAISE EXCEPTION 'Cannot apply RBAC migration: module names duplicate ignoring case/outer spaces';
    END IF;
END
$$;

ALTER TABLE users
    ALTER COLUMN name SET NOT NULL;
ALTER TABLE roles
    ALTER COLUMN name SET NOT NULL;
ALTER TABLE modules
    ALTER COLUMN name SET NOT NULL;
ALTER TABLE user_roles
    ALTER COLUMN user_id SET NOT NULL,
    ALTER COLUMN role_id SET NOT NULL;
ALTER TABLE permissions
    ALTER COLUMN role_id SET NOT NULL,
    ALTER COLUMN module_id SET NOT NULL;

ALTER TABLE user_roles
    ADD CONSTRAINT user_roles_user_id_role_id_key UNIQUE (user_id, role_id);

CREATE UNIQUE INDEX roles_name_normalized_uq
    ON roles (lower(btrim(name)));
CREATE UNIQUE INDEX modules_name_normalized_uq
    ON modules (lower(btrim(name)));

DO $$
DECLARE
    fk RECORD;
BEGIN
    FOR fk IN
        SELECT c.conname
        FROM pg_constraint c
        WHERE c.contype = 'f'
          AND c.conrelid = 'user_roles'::regclass
          AND c.confrelid = 'users'::regclass
          AND array_length(c.conkey, 1) = 1
          AND array_length(c.confkey, 1) = 1
          AND c.conkey[1] = (
              SELECT attnum FROM pg_attribute
              WHERE attrelid = 'user_roles'::regclass AND attname = 'user_id'
          )
          AND c.confkey[1] = (
              SELECT attnum FROM pg_attribute
              WHERE attrelid = 'users'::regclass AND attname = 'id'
          )
    LOOP
        EXECUTE format('ALTER TABLE user_roles DROP CONSTRAINT %I', fk.conname);
    END LOOP;

    FOR fk IN
        SELECT c.conname
        FROM pg_constraint c
        WHERE c.contype = 'f'
          AND c.conrelid = 'user_roles'::regclass
          AND c.confrelid = 'roles'::regclass
          AND array_length(c.conkey, 1) = 1
          AND array_length(c.confkey, 1) = 1
          AND c.conkey[1] = (
              SELECT attnum FROM pg_attribute
              WHERE attrelid = 'user_roles'::regclass AND attname = 'role_id'
          )
          AND c.confkey[1] = (
              SELECT attnum FROM pg_attribute
              WHERE attrelid = 'roles'::regclass AND attname = 'id'
          )
    LOOP
        EXECUTE format('ALTER TABLE user_roles DROP CONSTRAINT %I', fk.conname);
    END LOOP;

    FOR fk IN
        SELECT c.conname
        FROM pg_constraint c
        WHERE c.contype = 'f'
          AND c.conrelid = 'permissions'::regclass
          AND c.confrelid = 'roles'::regclass
          AND array_length(c.conkey, 1) = 1
          AND array_length(c.confkey, 1) = 1
          AND c.conkey[1] = (
              SELECT attnum FROM pg_attribute
              WHERE attrelid = 'permissions'::regclass AND attname = 'role_id'
          )
          AND c.confkey[1] = (
              SELECT attnum FROM pg_attribute
              WHERE attrelid = 'roles'::regclass AND attname = 'id'
          )
    LOOP
        EXECUTE format('ALTER TABLE permissions DROP CONSTRAINT %I', fk.conname);
    END LOOP;

    FOR fk IN
        SELECT c.conname
        FROM pg_constraint c
        WHERE c.contype = 'f'
          AND c.conrelid = 'permissions'::regclass
          AND c.confrelid = 'modules'::regclass
          AND array_length(c.conkey, 1) = 1
          AND array_length(c.confkey, 1) = 1
          AND c.conkey[1] = (
              SELECT attnum FROM pg_attribute
              WHERE attrelid = 'permissions'::regclass AND attname = 'module_id'
          )
          AND c.confkey[1] = (
              SELECT attnum FROM pg_attribute
              WHERE attrelid = 'modules'::regclass AND attname = 'id'
          )
    LOOP
        EXECUTE format('ALTER TABLE permissions DROP CONSTRAINT %I', fk.conname);
    END LOOP;
END
$$;

ALTER TABLE user_roles
    ADD CONSTRAINT user_roles_user_id_fkey
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    ADD CONSTRAINT user_roles_role_id_fkey
        FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE CASCADE;

ALTER TABLE permissions
    ADD CONSTRAINT permissions_role_id_fkey
        FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE CASCADE,
    ADD CONSTRAINT permissions_module_id_fkey
        FOREIGN KEY (module_id) REFERENCES modules(id) ON DELETE CASCADE;

COMMIT;
