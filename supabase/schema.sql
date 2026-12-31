-- Sprout database schema, exported from the Supabase project.
-- Contains the tables, functions, triggers, security policies, permissions and
-- the product image bucket. It contains no seller data and no keys.
--
-- To set up a new, empty Supabase project, run this file in the SQL Editor.
-- Do not run it on the existing project: these objects are already there.

set check_function_bodies = off;

create schema if not exists sprout_private;

grant usage on schema sprout_private to authenticated;

create table public.business_settings (
  shop_id uuid not null,
  currency text default 'PHP'::text not null,
  payment_method text default 'cash'::text not null,
  default_low_stock_threshold integer default 5 not null,
  show_shop_address boolean default true not null,
  show_contact_number boolean default true not null,
  show_shop_email boolean default false not null,
  show_seller_name boolean default false not null,
  receipt_footer text default 'Thank you for supporting our small business!'::text not null,
  notifications_enabled boolean default true not null,
  low_stock_enabled boolean default true not null,
  out_of_stock_enabled boolean default true not null,
  created_at timestamp with time zone default now() not null,
  updated_at timestamp with time zone default now() not null
);

create table public.inventory_movements (
  id uuid default gen_random_uuid() not null,
  shop_id uuid not null,
  product_id uuid not null,
  sale_id uuid,
  movement_type text not null,
  quantity_change integer not null,
  stock_before integer not null,
  stock_after integer not null,
  notes text,
  created_at timestamp with time zone default now() not null
);

create table public.notifications (
  id uuid default gen_random_uuid() not null,
  shop_id uuid not null,
  product_id uuid not null,
  type text not null,
  product_name text not null,
  stock integer not null,
  threshold integer not null,
  is_read boolean default false not null,
  is_resolved boolean default false not null,
  created_at timestamp with time zone default now() not null,
  updated_at timestamp with time zone default now() not null,
  resolved_at timestamp with time zone
);

create table public.products (
  id uuid default gen_random_uuid() not null,
  shop_id uuid not null,
  name text not null,
  category text not null,
  selling_price numeric(12,2) not null,
  unit_cost numeric(12,2) not null,
  stock integer default 0 not null,
  threshold integer default 5 not null,
  image_path text,
  is_archived boolean default false not null,
  created_at timestamp with time zone default now() not null,
  updated_at timestamp with time zone default now() not null
);

create table public.profiles (
  id uuid not null,
  name text default 'Seller'::text not null,
  avatar_path text,
  onboarding_completed boolean default false not null,
  created_at timestamp with time zone default now() not null,
  updated_at timestamp with time zone default now() not null
);

create table public.sale_items (
  id uuid default gen_random_uuid() not null,
  shop_id uuid not null,
  sale_id uuid not null,
  product_id uuid not null,
  product_name text not null,
  category text not null,
  quantity integer not null,
  selling_price numeric(12,2) not null,
  unit_cost numeric(12,2) not null,
  subtotal numeric(14,2) generated always as (((quantity)::numeric * selling_price)) stored,
  total_cost numeric(14,2) generated always as (((quantity)::numeric * unit_cost)) stored,
  gross_profit numeric(14,2) generated always as (((quantity)::numeric * (selling_price - unit_cost))) stored,
  created_at timestamp with time zone default now() not null
);

create table public.sales (
  id uuid default gen_random_uuid() not null,
  shop_id uuid not null,
  total_items integer not null,
  total_amount numeric(14,2) not null,
  total_cost numeric(14,2) not null,
  gross_profit numeric(14,2) generated always as ((total_amount - total_cost)) stored,
  payment_method text default 'cash'::text not null,
  cash_received numeric(14,2) not null,
  change_amount numeric(14,2) generated always as ((cash_received - total_amount)) stored,
  created_at timestamp with time zone default now() not null
);

create table public.shops (
  id uuid default gen_random_uuid() not null,
  owner_id uuid not null,
  name text default 'Your campus shop'::text not null,
  address text,
  contact_number text,
  email text,
  created_at timestamp with time zone default now() not null,
  updated_at timestamp with time zone default now() not null
);

CREATE OR REPLACE FUNCTION public.handle_new_user()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE

    v_shop_id UUID;

BEGIN

    -- 1. Create seller profile
    INSERT INTO public.profiles (
        id,
        name,
        avatar_path,
        onboarding_completed
    )
    VALUES (
        NEW.id,
        'Seller',
        NULL,
        FALSE
    )
    ON CONFLICT (id) DO NOTHING;


    -- 2. Create seller shop
    INSERT INTO public.shops (
        owner_id,
        name,
        address,
        contact_number,
        email
    )
    VALUES (
        NEW.id,
        'Your campus shop',
        NULL,
        NULL,
        NULL
    )
    ON CONFLICT (owner_id) DO NOTHING

    RETURNING id INTO v_shop_id;


    -- Retrieve existing shop if necessary
    IF v_shop_id IS NULL THEN

        SELECT id
        INTO STRICT v_shop_id
        FROM public.shops
        WHERE owner_id = NEW.id;

    END IF;


    -- 3. Create default business settings
    INSERT INTO public.business_settings (
        shop_id,
        currency,
        payment_method,
        default_low_stock_threshold,
        show_shop_address,
        show_contact_number,
        show_shop_email,
        show_seller_name,
        receipt_footer,
        notifications_enabled,
        low_stock_enabled,
        out_of_stock_enabled
    )
    VALUES (
        v_shop_id,
        'PHP',
        'cash',
        5,
        TRUE,
        TRUE,
        FALSE,
        FALSE,
        'Thank you for supporting our small business!',
        TRUE,
        TRUE,
        TRUE
    )
    ON CONFLICT (shop_id) DO NOTHING;


    -- Return newly created authentication record
    RETURN NEW;

END;
$function$;

CREATE OR REPLACE FUNCTION public.rls_auto_enable()
 RETURNS event_trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
DECLARE
  cmd record;
BEGIN
  FOR cmd IN
    SELECT *
    FROM pg_event_trigger_ddl_commands()
    WHERE command_tag IN ('CREATE TABLE', 'CREATE TABLE AS', 'SELECT INTO')
      AND object_type IN ('table','partitioned table')
  LOOP
     IF cmd.schema_name IS NOT NULL AND cmd.schema_name IN ('public') AND cmd.schema_name NOT IN ('pg_catalog','information_schema') AND cmd.schema_name NOT LIKE 'pg_toast%' AND cmd.schema_name NOT LIKE 'pg_temp%' THEN
      BEGIN
        EXECUTE format('alter table if exists %s enable row level security', cmd.object_identity);
        RAISE LOG 'rls_auto_enable: enabled RLS on %', cmd.object_identity;
      EXCEPTION
        WHEN OTHERS THEN
          RAISE LOG 'rls_auto_enable: failed to enable RLS on %', cmd.object_identity;
          RAISE;
      END;
     ELSE
        RAISE LOG 'rls_auto_enable: skip % (either system schema or not in enforced list: %.)', cmd.object_identity, cmd.schema_name;
     END IF;
  END LOOP;
END;
$function$;

CREATE OR REPLACE FUNCTION public.set_updated_at()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
BEGIN

    NEW.updated_at := NOW();

    RETURN NEW;

END;
$function$;

CREATE OR REPLACE FUNCTION public.sprout_archive_product(p_shop_id uuid, p_product_id uuid)
 RETURNS products
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
DECLARE
    v_product public.products%ROWTYPE;
BEGIN
    PERFORM sprout_private.assert_product_shop(p_shop_id);

    UPDATE public.products
    SET
        is_archived = true,
        updated_at = now()
    WHERE id = p_product_id
      AND shop_id = p_shop_id
    RETURNING * INTO v_product;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Product unavailable';
    END IF;

    RETURN v_product;
END;
$function$;

CREATE OR REPLACE FUNCTION public.sprout_complete_sale(p_shop_id uuid, p_sale_id uuid, p_items jsonb, p_cash_received numeric)
 RETURNS sales
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
DECLARE
    v_sale public.sales%ROWTYPE;
    v_product public.products%ROWTYPE;
    v_item record;

    v_item_count integer;

    v_total_items bigint := 0;
    v_total_amount numeric := 0;
    v_total_cost numeric := 0;

    v_stock_before integer;
    v_stock_after integer;
BEGIN

    -- Verify authenticated seller and shop ownership.

    PERFORM sprout_private.assert_product_shop(p_shop_id);

    IF p_sale_id IS NULL THEN
        RAISE EXCEPTION 'Invalid sale ID';
    END IF;

    IF p_items IS NULL
       OR jsonb_typeof(p_items) <> 'array' THEN
        RAISE EXCEPTION 'Invalid cart information';
    END IF;

    v_item_count := jsonb_array_length(p_items);

    IF v_item_count = 0 OR v_item_count > 200 THEN
        RAISE EXCEPTION 'Invalid cart size';
    END IF;

    IF p_cash_received IS NULL
       OR p_cash_received < 0
       OR p_cash_received::text IN (
           'NaN', 'Infinity', '-Infinity'
       )
       OR p_cash_received <> round(p_cash_received, 2)
    THEN
        RAISE EXCEPTION 'Invalid cash amount';
    END IF;


    -- Validate the cart items.

    IF EXISTS (
        SELECT 1
        FROM jsonb_to_recordset(p_items) AS item(
            product_id uuid,
            quantity integer,
            expected_selling_price numeric
        )
        WHERE item.product_id IS NULL
           OR item.quantity IS NULL
           OR item.quantity <= 0
           OR item.expected_selling_price IS NULL
           OR item.expected_selling_price <= 0
           OR item.expected_selling_price::text IN (
               'NaN', 'Infinity', '-Infinity'
           )
    ) THEN
        RAISE EXCEPTION 'Invalid cart item';
    END IF;

    IF (
        SELECT count(DISTINCT item.product_id)
        FROM jsonb_to_recordset(p_items) AS item(
            product_id uuid,
            quantity integer,
            expected_selling_price numeric
        )
    ) <> v_item_count THEN
        RAISE EXCEPTION 'Duplicate cart products';
    END IF;


    -- Serialize checkouts for the same shop.

    PERFORM 1
    FROM public.shops
    WHERE id = p_shop_id
      AND owner_id = auth.uid()
    FOR NO KEY UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Shop unavailable';
    END IF;


    -- Prevent duplicate sale submissions.

    SELECT *
    INTO v_sale
    FROM public.sales
    WHERE id = p_sale_id
      AND shop_id = p_shop_id;

    IF FOUND THEN

        IF v_sale.cash_received IS DISTINCT FROM p_cash_received
           OR (
               SELECT count(*)
               FROM public.sale_items
               WHERE sale_id = p_sale_id
                 AND shop_id = p_shop_id
           ) <> v_item_count
           OR EXISTS (
               SELECT 1
               FROM jsonb_to_recordset(p_items) AS item(
                   product_id uuid,
                   quantity integer,
                   expected_selling_price numeric
               )
               LEFT JOIN public.sale_items si
                   ON si.product_id = item.product_id
                  AND si.sale_id = p_sale_id
                  AND si.shop_id = p_shop_id
               WHERE si.id IS NULL
                  OR si.quantity <> item.quantity
                  OR si.selling_price <>
                     item.expected_selling_price
           )
        THEN
            RAISE EXCEPTION 'Conflicting sale request';
        END IF;

        RETURN v_sale;

    END IF;


    -- Lock products and calculate authoritative totals.

    FOR v_item IN
        SELECT *
        FROM jsonb_to_recordset(p_items) AS item(
            product_id uuid,
            quantity integer,
            expected_selling_price numeric
        )
        ORDER BY product_id
    LOOP

        SELECT *
        INTO v_product
        FROM public.products
        WHERE id = v_item.product_id
          AND shop_id = p_shop_id
          AND is_archived = false
        FOR UPDATE;

        IF NOT FOUND THEN
            RAISE EXCEPTION 'Product unavailable';
        END IF;

        IF v_product.stock < v_item.quantity THEN
            RAISE EXCEPTION
                'Insufficient stock for %',
                v_product.name;
        END IF;

        IF v_product.selling_price <>
           v_item.expected_selling_price THEN
            RAISE EXCEPTION
                'Price has changed for %. Refresh your cart.',
                v_product.name;
        END IF;

        v_total_items :=
            v_total_items + v_item.quantity;

        v_total_amount :=
            v_total_amount +
            (v_product.selling_price * v_item.quantity);

        v_total_cost :=
            v_total_cost +
            (v_product.unit_cost * v_item.quantity);

    END LOOP;


    -- Validate payment and total quantity.

    IF v_total_items > 2147483647 THEN
        RAISE EXCEPTION 'Cart quantity is too large';
    END IF;

    IF p_cash_received < v_total_amount THEN
        RAISE EXCEPTION 'Insufficient cash received';
    END IF;


    -- Create the sale record.

    INSERT INTO public.sales (
        id,
        shop_id,
        total_amount,
        total_cost,
        total_items,
        cash_received,
        payment_method,
        created_at
    )
    VALUES (
        p_sale_id,
        p_shop_id,
        v_total_amount,
        v_total_cost,
        v_total_items::integer,
        p_cash_received,
        'cash',
        now()
    )
    RETURNING * INTO v_sale;


    -- Save sale items and deduct inventory.

    FOR v_item IN
        SELECT *
        FROM jsonb_to_recordset(p_items) AS item(
            product_id uuid,
            quantity integer,
            expected_selling_price numeric
        )
        ORDER BY product_id
    LOOP

        SELECT *
        INTO v_product
        FROM public.products
        WHERE id = v_item.product_id
          AND shop_id = p_shop_id;

        v_stock_before := v_product.stock;

        v_stock_after :=
            v_stock_before - v_item.quantity;


        -- Save historical product information.

        INSERT INTO public.sale_items (
            id,
            sale_id,
            shop_id,
            product_id,
            product_name,
            category,
            quantity,
            selling_price,
            unit_cost,
            created_at
        )
        VALUES (
            gen_random_uuid(),
            p_sale_id,
            p_shop_id,
            v_product.id,
            v_product.name,
            v_product.category,
            v_item.quantity,
            v_product.selling_price,
            v_product.unit_cost,
            now()
        );


        -- Deduct product stock.

        UPDATE public.products
        SET
            stock = v_stock_after,
            updated_at = now()
        WHERE id = v_product.id
          AND shop_id = p_shop_id;


        -- Record inventory movement.

        INSERT INTO public.inventory_movements (
            id,
            shop_id,
            product_id,
            sale_id,
            movement_type,
            quantity_change,
            stock_before,
            stock_after,
            notes,
            created_at
        )
        VALUES (
            gen_random_uuid(),
            p_shop_id,
            v_product.id,
            p_sale_id,
            'sale',
            -v_item.quantity,
            v_stock_before,
            v_stock_after,
            'Stock deducted from completed sale',
            now()
        );

    END LOOP;

    RETURN v_sale;

END;
$function$;

CREATE OR REPLACE FUNCTION public.sprout_create_product(p_shop_id uuid, p_product_id uuid, p_name text, p_category text, p_selling_price numeric, p_unit_cost numeric, p_stock integer, p_threshold integer)
 RETURNS products
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
DECLARE
    v_product public.products%ROWTYPE;
BEGIN
    PERFORM sprout_private.assert_product_shop(p_shop_id);

    IF p_product_id IS NULL
       OR p_name IS NULL
       OR char_length(btrim(p_name)) NOT BETWEEN 1 AND 100
       OR p_category IS NULL
       OR p_category NOT IN ('Food', 'Drinks', 'Item')
       OR p_selling_price IS NULL
       OR p_selling_price <= 0
       OR p_selling_price::text IN ('NaN', 'Infinity', '-Infinity')
       OR p_unit_cost IS NULL
       OR p_unit_cost < 0
       OR p_unit_cost::text IN ('NaN', 'Infinity', '-Infinity')
       OR p_stock IS NULL
       OR p_stock < 0
       OR p_threshold IS NULL
       OR p_threshold < 0
    THEN
        RAISE EXCEPTION 'Invalid product information';
    END IF;

    INSERT INTO public.products (
        id,
        shop_id,
        name,
        category,
        selling_price,
        unit_cost,
        stock,
        threshold,
        is_archived,
        created_at,
        updated_at
    )
    VALUES (
        p_product_id,
        p_shop_id,
        btrim(p_name),
        p_category,
        p_selling_price,
        p_unit_cost,
        p_stock,
        p_threshold,
        false,
        now(),
        now()
    )
    RETURNING * INTO v_product;

    IF p_stock > 0 THEN
        INSERT INTO public.inventory_movements (
            id,
            shop_id,
            product_id,
            movement_type,
            quantity_change,
            stock_before,
            stock_after,
            notes,
            created_at
        )
        VALUES (
            gen_random_uuid(),
            p_shop_id,
            v_product.id,
            'initial',
            p_stock,
            0,
            p_stock,
            'Initial product stock',
            now()
        );
    END IF;

    RETURN v_product;
END;
$function$;

CREATE OR REPLACE FUNCTION public.sprout_mark_notifications_read(p_shop_id uuid, p_notification_id uuid DEFAULT NULL::uuid)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
DECLARE
    v_count integer;
BEGIN

    PERFORM sprout_private.assert_product_shop(p_shop_id);

    UPDATE public.notifications
    SET
        is_read = true,
        updated_at = now()
    WHERE shop_id = p_shop_id
      AND is_resolved = false
      AND is_read = false
      AND (
          p_notification_id IS NULL
          OR id = p_notification_id
      );

    GET DIAGNOSTICS v_count = ROW_COUNT;

    RETURN v_count;

END;
$function$;

CREATE OR REPLACE FUNCTION public.sprout_restock_product(p_shop_id uuid, p_product_id uuid, p_movement_id uuid, p_quantity integer, p_notes text DEFAULT NULL::text)
 RETURNS products
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
DECLARE
    v_product public.products%ROWTYPE;
    v_existing public.inventory_movements%ROWTYPE;
    v_stock_before integer;
BEGIN
    PERFORM sprout_private.assert_product_shop(p_shop_id);

    IF p_movement_id IS NULL
       OR p_quantity IS NULL
       OR p_quantity <= 0
       OR char_length(p_notes) > 500 THEN
        RAISE EXCEPTION 'Invalid restock information';
    END IF;

    SELECT *
    INTO v_product
    FROM public.products
    WHERE id = p_product_id
      AND shop_id = p_shop_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Product unavailable';
    END IF;

    -- Prevent duplicate restock requests

    SELECT *
    INTO v_existing
    FROM public.inventory_movements
    WHERE id = p_movement_id
      AND shop_id = p_shop_id;

    IF FOUND THEN
        IF v_existing.product_id = p_product_id
           AND v_existing.movement_type = 'restock'
           AND v_existing.quantity_change = p_quantity
           AND v_existing.notes IS NOT DISTINCT FROM p_notes THEN
            RETURN v_product;
        END IF;

        RAISE EXCEPTION 'Conflicting movement request';
    END IF;

    IF v_product.is_archived THEN
        RAISE EXCEPTION 'Product is archived';
    END IF;

    v_stock_before := v_product.stock;

    IF v_stock_before::bigint + p_quantity > 2147483647 THEN
        RAISE EXCEPTION 'Stock limit exceeded';
    END IF;

    UPDATE public.products
    SET
        stock = stock + p_quantity,
        updated_at = now()
    WHERE id = p_product_id
      AND shop_id = p_shop_id
    RETURNING * INTO v_product;

    INSERT INTO public.inventory_movements (
        id,
        shop_id,
        product_id,
        movement_type,
        quantity_change,
        stock_before,
        stock_after,
        notes,
        created_at
    )
    VALUES (
        p_movement_id,
        p_shop_id,
        p_product_id,
        'restock',
        p_quantity,
        v_stock_before,
        v_product.stock,
        p_notes,
        now()
    );

    RETURN v_product;
END;
$function$;

CREATE OR REPLACE FUNCTION public.sprout_set_product_image(p_shop_id uuid, p_product_id uuid, p_image_path text DEFAULT NULL::text, p_expected_image_path text DEFAULT NULL::text)
 RETURNS products
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
DECLARE
    v_product public.products%ROWTYPE;
BEGIN

    PERFORM sprout_private.assert_product_shop(p_shop_id);

    SELECT *
    INTO v_product
    FROM public.products
    WHERE id = p_product_id
      AND shop_id = p_shop_id
      AND is_archived = false
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Product unavailable';
    END IF;

    IF v_product.image_path IS NOT DISTINCT FROM p_image_path THEN
        RETURN v_product;
    END IF;

    IF v_product.image_path IS DISTINCT FROM p_expected_image_path THEN
        RAISE EXCEPTION 'Product image has changed. Refresh and try again.';
    END IF;

    IF p_image_path IS NOT NULL THEN

        IF split_part(p_image_path, '/', 1) <> p_shop_id::text
           OR split_part(p_image_path, '/', 2) <> p_product_id::text
           OR array_length(
               storage.foldername(p_image_path), 1
           ) IS DISTINCT FROM 2
           OR split_part(p_image_path, '/', 3)
               !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}[.](jpg|png|webp)$'
           OR NOT EXISTS (
               SELECT 1
               FROM storage.objects
               WHERE bucket_id = 'product-images'
                 AND name = p_image_path
           )
        THEN
            RAISE EXCEPTION 'Invalid product image path';
        END IF;

    END IF;

    UPDATE public.products
    SET
        image_path = p_image_path,
        updated_at = now()
    WHERE id = p_product_id
      AND shop_id = p_shop_id
    RETURNING * INTO v_product;

    RETURN v_product;

END;
$function$;

CREATE OR REPLACE FUNCTION public.sprout_sync_stock_notifications(p_shop_id uuid)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
DECLARE
    v_product record;
    v_count integer;
BEGIN

    PERFORM sprout_private.assert_product_shop(p_shop_id);

    FOR v_product IN
        SELECT id
        FROM public.products
        WHERE shop_id = p_shop_id
        ORDER BY id
    LOOP

        PERFORM sprout_private.reconcile_stock_alert(
            p_shop_id,
            v_product.id
        );

    END LOOP;

    SELECT count(*)::integer
    INTO v_count
    FROM public.notifications
    WHERE shop_id = p_shop_id
      AND is_resolved = false;

    RETURN v_count;

END;
$function$;

CREATE OR REPLACE FUNCTION public.sprout_update_product(p_shop_id uuid, p_product_id uuid, p_name text, p_category text, p_selling_price numeric, p_unit_cost numeric, p_threshold integer, p_expected_stock integer DEFAULT NULL::integer, p_new_stock integer DEFAULT NULL::integer)
 RETURNS products
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
DECLARE
    v_product public.products%ROWTYPE;
    v_stock_before integer;
    v_stock_after integer;
BEGIN
    PERFORM sprout_private.assert_product_shop(p_shop_id);

    IF p_name IS NULL
       OR char_length(btrim(p_name)) NOT BETWEEN 1 AND 100
       OR p_category IS NULL
       OR p_category NOT IN ('Food', 'Drinks', 'Item')
       OR p_selling_price IS NULL
       OR p_selling_price <= 0
       OR p_selling_price::text IN ('NaN', 'Infinity', '-Infinity')
       OR p_unit_cost IS NULL
       OR p_unit_cost < 0
       OR p_unit_cost::text IN ('NaN', 'Infinity', '-Infinity')
       OR p_threshold IS NULL
       OR p_threshold < 0
    THEN
        RAISE EXCEPTION 'Invalid product information';
    END IF;

    SELECT *
    INTO v_product
    FROM public.products
    WHERE id = p_product_id
      AND shop_id = p_shop_id
      AND is_archived = false
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Product unavailable';
    END IF;

    v_stock_before := v_product.stock;
    v_stock_after := v_stock_before;

    IF p_new_stock IS NOT NULL
       OR p_expected_stock IS NOT NULL THEN

        IF p_new_stock IS NULL
           OR p_expected_stock IS NULL
           OR p_new_stock < 0 THEN
            RAISE EXCEPTION 'Invalid stock adjustment';
        END IF;

        IF p_expected_stock IS DISTINCT FROM v_stock_before THEN
            RAISE EXCEPTION 'Stock has changed. Refresh and try again.';
        END IF;

        v_stock_after := p_new_stock;
    END IF;

    UPDATE public.products
    SET
        name = btrim(p_name),
        category = p_category,
        selling_price = p_selling_price,
        unit_cost = p_unit_cost,
        threshold = p_threshold,
        stock = v_stock_after,
        updated_at = now()
    WHERE id = p_product_id
      AND shop_id = p_shop_id
    RETURNING * INTO v_product;

    IF v_stock_after <> v_stock_before THEN
        INSERT INTO public.inventory_movements (
            id,
            shop_id,
            product_id,
            movement_type,
            quantity_change,
            stock_before,
            stock_after,
            notes,
            created_at
        )
        VALUES (
            gen_random_uuid(),
            p_shop_id,
            p_product_id,
            'adjustment',
            v_stock_after - v_stock_before,
            v_stock_before,
            v_stock_after,
            'Manual stock adjustment',
            now()
        );
    END IF;

    RETURN v_product;
END;
$function$;

CREATE OR REPLACE FUNCTION sprout_private.assert_product_shop(p_shop_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
BEGIN
    IF auth.uid() IS NULL OR NOT EXISTS (
        SELECT 1
        FROM public.shops s
        JOIN public.profiles p ON p.id = s.owner_id
        JOIN auth.users u ON u.id = p.id
        WHERE s.id = p_shop_id
          AND s.owner_id = auth.uid()
          AND p.onboarding_completed = true
          AND u.email_confirmed_at IS NOT NULL
    ) THEN
        RAISE EXCEPTION 'Unauthorized shop access'
            USING ERRCODE = '42501';
    END IF;
END;
$function$;

CREATE OR REPLACE FUNCTION sprout_private.handle_notification_preferences()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
DECLARE
    v_product record;
BEGIN

    FOR v_product IN
        SELECT id
        FROM public.products
        WHERE shop_id = NEW.shop_id
        ORDER BY id
    LOOP

        PERFORM sprout_private.reconcile_stock_alert(
            NEW.shop_id,
            v_product.id
        );

    END LOOP;

    RETURN NEW;

END;
$function$;

CREATE OR REPLACE FUNCTION sprout_private.handle_product_stock_notification()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
BEGIN

    PERFORM sprout_private.reconcile_stock_alert(
        NEW.shop_id,
        NEW.id
    );

    RETURN NEW;

END;
$function$;

CREATE OR REPLACE FUNCTION sprout_private.owns_shop(p_shop_id uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
    SELECT EXISTS (
        SELECT 1
        FROM public.shops AS s
        WHERE s.id = p_shop_id
            AND s.owner_id = (SELECT auth.uid())
    );
$function$;

CREATE OR REPLACE FUNCTION sprout_private.reconcile_stock_alert(p_shop_id uuid, p_product_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
DECLARE
    v_product public.products%ROWTYPE;
    v_settings public.business_settings%ROWTYPE;
    v_type text;
BEGIN

    SELECT *
    INTO v_product
    FROM public.products
    WHERE id = p_product_id
      AND shop_id = p_shop_id
    FOR NO KEY UPDATE;

    IF NOT FOUND THEN
        RETURN;
    END IF;

    SELECT *
    INTO v_settings
    FROM public.business_settings
    WHERE shop_id = p_shop_id;


    -- Determine the applicable notification type.

    IF v_product.is_archived
       OR v_settings.notifications_enabled IS NOT TRUE THEN

        v_type := NULL;

    ELSIF v_product.stock = 0
          AND v_settings.out_of_stock_enabled THEN

        v_type := 'out_of_stock';

    ELSIF v_product.stock > 0
          AND v_product.stock <= v_product.threshold
          AND v_settings.low_stock_enabled THEN

        v_type := 'low_stock';

    ELSE

        v_type := NULL;

    END IF;


    -- Resolve an alert when stock becomes healthy,
    -- the product is archived, or notifications are disabled.

    IF v_type IS NULL THEN

        UPDATE public.notifications
        SET
            is_resolved = true,
            is_read = true,
            resolved_at = now(),
            updated_at = now()
        WHERE shop_id = p_shop_id
          AND product_id = p_product_id
          AND is_resolved = false;

        RETURN;

    END IF;


    -- Create or update the single active stock notification.

    INSERT INTO public.notifications AS existing (
        id,
        shop_id,
        product_id,
        product_name,
        type,
        stock,
        threshold,
        is_read,
        is_resolved,
        created_at,
        updated_at
    )
    VALUES (
        gen_random_uuid(),
        p_shop_id,
        p_product_id,
        v_product.name,
        v_type,
        v_product.stock,
        v_product.threshold,
        false,
        false,
        now(),
        now()
    )
    ON CONFLICT (shop_id, product_id)
    WHERE is_resolved = false
    DO UPDATE SET
        product_name = EXCLUDED.product_name,
        type = EXCLUDED.type,
        stock = EXCLUDED.stock,
        threshold = EXCLUDED.threshold,

        is_read = CASE
            WHEN existing.type <> 'out_of_stock'
             AND EXCLUDED.type = 'out_of_stock'
            THEN false
            ELSE existing.is_read
        END,

        updated_at = now()

    WHERE existing.product_name
              IS DISTINCT FROM EXCLUDED.product_name
       OR existing.type
              IS DISTINCT FROM EXCLUDED.type
       OR existing.stock
              IS DISTINCT FROM EXCLUDED.stock
       OR existing.threshold
              IS DISTINCT FROM EXCLUDED.threshold;

END;
$function$;

alter table public.business_settings add constraint business_settings_pkey PRIMARY KEY (shop_id);

alter table public.inventory_movements add constraint inventory_movements_pkey PRIMARY KEY (id);

alter table public.notifications add constraint notifications_pkey PRIMARY KEY (id);

alter table public.products add constraint products_pkey PRIMARY KEY (id);

alter table public.profiles add constraint profiles_pkey PRIMARY KEY (id);

alter table public.sale_items add constraint sale_items_pkey PRIMARY KEY (id);

alter table public.sales add constraint sales_pkey PRIMARY KEY (id);

alter table public.shops add constraint shops_pkey PRIMARY KEY (id);

alter table public.products add constraint products_shop_id_id_unique UNIQUE (shop_id, id);

alter table public.sale_items add constraint sale_items_unique_product UNIQUE (sale_id, product_id);

alter table public.sales add constraint sales_shop_id_id_unique UNIQUE (shop_id, id);

alter table public.shops add constraint shops_owner_id_key UNIQUE (owner_id);

alter table public.business_settings add constraint business_settings_currency_valid CHECK ((currency = 'PHP'::text));

alter table public.business_settings add constraint business_settings_footer_length CHECK ((char_length(receipt_footer) <= 200));

alter table public.business_settings add constraint business_settings_payment_valid CHECK ((payment_method = 'cash'::text));

alter table public.business_settings add constraint business_settings_threshold_valid CHECK ((default_low_stock_threshold >= 0));

alter table public.inventory_movements add constraint inventory_movements_direction_valid CHECK ((((movement_type = 'initial'::text) AND (stock_before = 0) AND (quantity_change > 0)) OR ((movement_type = 'restock'::text) AND (quantity_change > 0)) OR ((movement_type = 'sale'::text) AND (quantity_change < 0)) OR (movement_type = 'adjustment'::text)));

alter table public.inventory_movements add constraint inventory_movements_notes_valid CHECK (((notes IS NULL) OR (char_length(notes) <= 500)));

alter table public.inventory_movements add constraint inventory_movements_quantity_valid CHECK ((quantity_change <> 0));

alter table public.inventory_movements add constraint inventory_movements_sale_reference_valid CHECK ((((movement_type = 'sale'::text) AND (sale_id IS NOT NULL)) OR ((movement_type <> 'sale'::text) AND (sale_id IS NULL))));

alter table public.inventory_movements add constraint inventory_movements_stock_after_valid CHECK ((stock_after >= 0));

alter table public.inventory_movements add constraint inventory_movements_stock_balance_valid CHECK (((stock_after)::bigint = ((stock_before)::bigint + (quantity_change)::bigint)));

alter table public.inventory_movements add constraint inventory_movements_stock_before_valid CHECK ((stock_before >= 0));

alter table public.inventory_movements add constraint inventory_movements_type_valid CHECK ((movement_type = ANY (ARRAY['initial'::text, 'restock'::text, 'sale'::text, 'adjustment'::text])));

alter table public.notifications add constraint notifications_product_name_valid CHECK (((char_length(TRIM(BOTH FROM product_name)) >= 1) AND (char_length(TRIM(BOTH FROM product_name)) <= 100)));

alter table public.notifications add constraint notifications_resolution_valid CHECK ((((is_resolved = true) AND (resolved_at IS NOT NULL)) OR ((is_resolved = false) AND (resolved_at IS NULL))));

alter table public.notifications add constraint notifications_stock_condition_valid CHECK ((is_resolved OR ((type = 'out_of_stock'::text) AND (stock = 0)) OR ((type = 'low_stock'::text) AND (stock > 0) AND (stock <= threshold))));

alter table public.notifications add constraint notifications_stock_valid CHECK ((stock >= 0));

alter table public.notifications add constraint notifications_threshold_valid CHECK ((threshold >= 0));

alter table public.notifications add constraint notifications_type_valid CHECK ((type = ANY (ARRAY['low_stock'::text, 'out_of_stock'::text])));

alter table public.products add constraint products_category_valid CHECK ((category = ANY (ARRAY['Food'::text, 'Drinks'::text, 'Item'::text])));

alter table public.products add constraint products_name_valid CHECK (((char_length(TRIM(BOTH FROM name)) >= 1) AND (char_length(TRIM(BOTH FROM name)) <= 100)));

alter table public.products add constraint products_selling_price_valid CHECK (((selling_price > (0)::numeric) AND (selling_price <> 'NaN'::numeric)));

alter table public.products add constraint products_stock_valid CHECK ((stock >= 0));

alter table public.products add constraint products_threshold_valid CHECK ((threshold >= 0));

alter table public.products add constraint products_unit_cost_valid CHECK (((unit_cost >= (0)::numeric) AND (unit_cost <> 'NaN'::numeric)));

alter table public.profiles add constraint profiles_name_length CHECK (((char_length(TRIM(BOTH FROM name)) >= 2) AND (char_length(TRIM(BOTH FROM name)) <= 50)));

alter table public.sale_items add constraint sale_items_category_valid CHECK ((category = ANY (ARRAY['Food'::text, 'Drinks'::text, 'Item'::text])));

alter table public.sale_items add constraint sale_items_product_name_valid CHECK (((char_length(TRIM(BOTH FROM product_name)) >= 1) AND (char_length(TRIM(BOTH FROM product_name)) <= 100)));

alter table public.sale_items add constraint sale_items_quantity_valid CHECK ((quantity > 0));

alter table public.sale_items add constraint sale_items_selling_price_valid CHECK (((selling_price > (0)::numeric) AND (selling_price <> 'NaN'::numeric)));

alter table public.sale_items add constraint sale_items_unit_cost_valid CHECK (((unit_cost >= (0)::numeric) AND (unit_cost <> 'NaN'::numeric)));

alter table public.sales add constraint sales_cash_received_valid CHECK (((cash_received >= total_amount) AND (cash_received <> 'NaN'::numeric)));

alter table public.sales add constraint sales_payment_method_valid CHECK ((payment_method = 'cash'::text));

alter table public.sales add constraint sales_total_amount_valid CHECK (((total_amount > (0)::numeric) AND (total_amount <> 'NaN'::numeric)));

alter table public.sales add constraint sales_total_cost_valid CHECK (((total_cost >= (0)::numeric) AND (total_cost <> 'NaN'::numeric)));

alter table public.sales add constraint sales_total_items_valid CHECK ((total_items > 0));

alter table public.shops add constraint shops_address_length CHECK ((char_length(address) <= 200));

alter table public.shops add constraint shops_contact_number_length CHECK ((char_length(contact_number) <= 30));

alter table public.shops add constraint shops_email_length CHECK ((char_length(email) <= 254));

alter table public.shops add constraint shops_name_length CHECK (((char_length(TRIM(BOTH FROM name)) >= 2) AND (char_length(TRIM(BOTH FROM name)) <= 80)));

alter table public.business_settings add constraint business_settings_shop_id_fkey FOREIGN KEY (shop_id) REFERENCES shops(id) ON DELETE CASCADE;

alter table public.inventory_movements add constraint inventory_movements_product_fkey FOREIGN KEY (shop_id, product_id) REFERENCES products(shop_id, id) DEFERRABLE INITIALLY DEFERRED;

alter table public.inventory_movements add constraint inventory_movements_sale_fkey FOREIGN KEY (shop_id, sale_id) REFERENCES sales(shop_id, id) DEFERRABLE INITIALLY DEFERRED;

alter table public.inventory_movements add constraint inventory_movements_shop_id_fkey FOREIGN KEY (shop_id) REFERENCES shops(id) ON DELETE CASCADE;

alter table public.notifications add constraint notifications_product_fkey FOREIGN KEY (shop_id, product_id) REFERENCES products(shop_id, id) DEFERRABLE INITIALLY DEFERRED;

alter table public.notifications add constraint notifications_shop_id_fkey FOREIGN KEY (shop_id) REFERENCES shops(id) ON DELETE CASCADE;

alter table public.products add constraint products_shop_id_fkey FOREIGN KEY (shop_id) REFERENCES shops(id) ON DELETE CASCADE;

alter table public.profiles add constraint profiles_id_fkey FOREIGN KEY (id) REFERENCES auth.users(id) ON DELETE CASCADE;

alter table public.sale_items add constraint sale_items_product_fkey FOREIGN KEY (shop_id, product_id) REFERENCES products(shop_id, id) DEFERRABLE INITIALLY DEFERRED;

alter table public.sale_items add constraint sale_items_sale_fkey FOREIGN KEY (shop_id, sale_id) REFERENCES sales(shop_id, id) ON DELETE CASCADE;

alter table public.sales add constraint sales_shop_id_fkey FOREIGN KEY (shop_id) REFERENCES shops(id) ON DELETE CASCADE;

alter table public.shops add constraint shops_owner_id_fkey FOREIGN KEY (owner_id) REFERENCES auth.users(id) ON DELETE CASCADE;

CREATE UNIQUE INDEX inventory_movements_sale_product_idx ON public.inventory_movements USING btree (shop_id, sale_id, product_id) WHERE (sale_id IS NOT NULL);

CREATE INDEX inventory_movements_shop_created_at_idx ON public.inventory_movements USING btree (shop_id, created_at DESC);

CREATE INDEX inventory_movements_shop_product_idx ON public.inventory_movements USING btree (shop_id, product_id, created_at DESC);

CREATE UNIQUE INDEX notifications_active_product_idx ON public.notifications USING btree (shop_id, product_id) WHERE (is_resolved = false);

CREATE INDEX notifications_shop_created_at_idx ON public.notifications USING btree (shop_id, created_at DESC);

CREATE INDEX notifications_unread_idx ON public.notifications USING btree (shop_id, created_at DESC) WHERE ((is_read = false) AND (is_resolved = false));

CREATE UNIQUE INDEX products_unique_active_name ON public.products USING btree (shop_id, lower(TRIM(BOTH FROM name))) WHERE (is_archived = false);

CREATE INDEX sale_items_shop_product_idx ON public.sale_items USING btree (shop_id, product_id);

CREATE INDEX sale_items_shop_sale_idx ON public.sale_items USING btree (shop_id, sale_id);

CREATE INDEX sales_shop_created_at_idx ON public.sales USING btree (shop_id, created_at DESC);

CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION handle_new_user();

CREATE TRIGGER business_settings_set_updated_at BEFORE UPDATE ON public.business_settings FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER sprout_notification_preferences_changed AFTER INSERT OR UPDATE OF notifications_enabled, low_stock_enabled, out_of_stock_enabled ON public.business_settings FOR EACH ROW EXECUTE FUNCTION sprout_private.handle_notification_preferences();

CREATE TRIGGER notifications_set_updated_at BEFORE UPDATE ON public.notifications FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER products_set_updated_at BEFORE UPDATE ON public.products FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER sprout_product_stock_notification AFTER INSERT OR UPDATE OF name, stock, threshold, is_archived ON public.products FOR EACH ROW EXECUTE FUNCTION sprout_private.handle_product_stock_notification();

CREATE TRIGGER profiles_set_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER shops_set_updated_at BEFORE UPDATE ON public.shops FOR EACH ROW EXECUTE FUNCTION set_updated_at();

alter table public.business_settings enable row level security;

alter table public.inventory_movements enable row level security;

alter table public.notifications enable row level security;

alter table public.products enable row level security;

alter table public.profiles enable row level security;

alter table public.sale_items enable row level security;

alter table public.sales enable row level security;

alter table public.shops enable row level security;

create policy business_settings_select_own on public.business_settings as permissive for select to authenticated
  using (sprout_private.owns_shop(shop_id));

create policy business_settings_update_own on public.business_settings as permissive for update to authenticated
  using (sprout_private.owns_shop(shop_id))
  with check (sprout_private.owns_shop(shop_id));

create policy inventory_movements_select_own on public.inventory_movements as permissive for select to authenticated
  using (sprout_private.owns_shop(shop_id));

create policy notifications_select_own on public.notifications as permissive for select to authenticated
  using (sprout_private.owns_shop(shop_id));

create policy products_select_own on public.products as permissive for select to authenticated
  using (sprout_private.owns_shop(shop_id));

create policy profiles_select_own on public.profiles as permissive for select to authenticated
  using ((id = ( SELECT auth.uid() AS uid)));

create policy profiles_update_own on public.profiles as permissive for update to authenticated
  using ((id = ( SELECT auth.uid() AS uid)))
  with check ((id = ( SELECT auth.uid() AS uid)));

create policy sale_items_select_own on public.sale_items as permissive for select to authenticated
  using (sprout_private.owns_shop(shop_id));

create policy sales_select_own on public.sales as permissive for select to authenticated
  using (sprout_private.owns_shop(shop_id));

create policy shops_select_own on public.shops as permissive for select to authenticated
  using ((owner_id = ( SELECT auth.uid() AS uid)));

create policy shops_update_own on public.shops as permissive for update to authenticated
  using ((owner_id = ( SELECT auth.uid() AS uid)))
  with check ((owner_id = ( SELECT auth.uid() AS uid)));

create policy product_images_delete_unused on storage.objects as permissive for delete to authenticated
  using (((bucket_id = 'product-images'::text) AND (EXISTS ( SELECT 1
   FROM products p
  WHERE (((p.shop_id)::text = split_part(objects.name, '/'::text, 1)) AND ((p.id)::text = split_part(objects.name, '/'::text, 2)) AND (p.image_path IS DISTINCT FROM objects.name) AND sprout_private.owns_shop(p.shop_id))))));

create policy product_images_insert_own on storage.objects as permissive for insert to authenticated
  with check (((bucket_id = 'product-images'::text) AND (array_length(storage.foldername(name), 1) = 2) AND (split_part(name, '/'::text, 3) ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}[.](jpg|png|webp)$'::text) AND (EXISTS ( SELECT 1
   FROM products p
  WHERE (((p.shop_id)::text = split_part(objects.name, '/'::text, 1)) AND ((p.id)::text = split_part(objects.name, '/'::text, 2)) AND (p.is_archived = false) AND sprout_private.owns_shop(p.shop_id))))));

create policy product_images_select_own on storage.objects as permissive for select to authenticated
  using (((bucket_id = 'product-images'::text) AND (EXISTS ( SELECT 1
   FROM products p
  WHERE (((p.shop_id)::text = split_part(objects.name, '/'::text, 1)) AND ((p.id)::text = split_part(objects.name, '/'::text, 2)) AND sprout_private.owns_shop(p.shop_id))))));

revoke all on public.business_settings from public, anon, authenticated, service_role;

revoke all on public.inventory_movements from public, anon, authenticated, service_role;

revoke all on public.notifications from public, anon, authenticated, service_role;

revoke all on public.products from public, anon, authenticated, service_role;

revoke all on public.profiles from public, anon, authenticated, service_role;

revoke all on public.sale_items from public, anon, authenticated, service_role;

revoke all on public.sales from public, anon, authenticated, service_role;

revoke all on public.shops from public, anon, authenticated, service_role;

grant select on public.business_settings to authenticated;

grant maintain, references, trigger, truncate on public.business_settings to service_role;

grant select on public.inventory_movements to authenticated;

grant maintain, references, trigger, truncate on public.inventory_movements to service_role;

grant select on public.notifications to authenticated;

grant maintain, references, trigger, truncate on public.notifications to service_role;

grant select on public.products to authenticated;

grant maintain, references, trigger, truncate on public.products to service_role;

grant select on public.profiles to authenticated;

grant maintain, references, trigger, truncate on public.profiles to service_role;

grant select on public.sale_items to authenticated;

grant maintain, references, trigger, truncate on public.sale_items to service_role;

grant select on public.sales to authenticated;

grant maintain, references, trigger, truncate on public.sales to service_role;

grant select on public.shops to authenticated;

grant maintain, references, trigger, truncate on public.shops to service_role;

grant update (default_low_stock_threshold, show_shop_address, show_contact_number, show_shop_email, show_seller_name, receipt_footer, notifications_enabled, low_stock_enabled, out_of_stock_enabled) on public.business_settings to authenticated;

grant update (name, avatar_path, onboarding_completed) on public.profiles to authenticated;

grant update (name, address, contact_number, email) on public.shops to authenticated;

revoke all on function public.handle_new_user() from public, anon, authenticated, service_role;

revoke all on function public.rls_auto_enable() from public, anon, authenticated, service_role;

revoke all on function public.set_updated_at() from public, anon, authenticated, service_role;

revoke all on function public.sprout_archive_product(p_shop_id uuid, p_product_id uuid) from public, anon, authenticated, service_role;

revoke all on function public.sprout_complete_sale(p_shop_id uuid, p_sale_id uuid, p_items jsonb, p_cash_received numeric) from public, anon, authenticated, service_role;

revoke all on function public.sprout_create_product(p_shop_id uuid, p_product_id uuid, p_name text, p_category text, p_selling_price numeric, p_unit_cost numeric, p_stock integer, p_threshold integer) from public, anon, authenticated, service_role;

revoke all on function public.sprout_mark_notifications_read(p_shop_id uuid, p_notification_id uuid) from public, anon, authenticated, service_role;

revoke all on function public.sprout_restock_product(p_shop_id uuid, p_product_id uuid, p_movement_id uuid, p_quantity integer, p_notes text) from public, anon, authenticated, service_role;

revoke all on function public.sprout_set_product_image(p_shop_id uuid, p_product_id uuid, p_image_path text, p_expected_image_path text) from public, anon, authenticated, service_role;

revoke all on function public.sprout_sync_stock_notifications(p_shop_id uuid) from public, anon, authenticated, service_role;

revoke all on function public.sprout_update_product(p_shop_id uuid, p_product_id uuid, p_name text, p_category text, p_selling_price numeric, p_unit_cost numeric, p_threshold integer, p_expected_stock integer, p_new_stock integer) from public, anon, authenticated, service_role;

revoke all on function sprout_private.assert_product_shop(p_shop_id uuid) from public, anon, authenticated, service_role;

revoke all on function sprout_private.handle_notification_preferences() from public, anon, authenticated, service_role;

revoke all on function sprout_private.handle_product_stock_notification() from public, anon, authenticated, service_role;

revoke all on function sprout_private.owns_shop(p_shop_id uuid) from public, anon, authenticated, service_role;

revoke all on function sprout_private.reconcile_stock_alert(p_shop_id uuid, p_product_id uuid) from public, anon, authenticated, service_role;

grant execute on function public.sprout_archive_product(p_shop_id uuid, p_product_id uuid) to authenticated;

grant execute on function public.sprout_complete_sale(p_shop_id uuid, p_sale_id uuid, p_items jsonb, p_cash_received numeric) to authenticated;

grant execute on function public.sprout_create_product(p_shop_id uuid, p_product_id uuid, p_name text, p_category text, p_selling_price numeric, p_unit_cost numeric, p_stock integer, p_threshold integer) to authenticated;

grant execute on function public.sprout_mark_notifications_read(p_shop_id uuid, p_notification_id uuid) to authenticated;

grant execute on function public.sprout_restock_product(p_shop_id uuid, p_product_id uuid, p_movement_id uuid, p_quantity integer, p_notes text) to authenticated;

grant execute on function public.sprout_set_product_image(p_shop_id uuid, p_product_id uuid, p_image_path text, p_expected_image_path text) to authenticated;

grant execute on function public.sprout_sync_stock_notifications(p_shop_id uuid) to authenticated;

grant execute on function public.sprout_update_product(p_shop_id uuid, p_product_id uuid, p_name text, p_category text, p_selling_price numeric, p_unit_cost numeric, p_threshold integer, p_expected_stock integer, p_new_stock integer) to authenticated;

grant execute on function sprout_private.owns_shop(p_shop_id uuid) to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values ('product-images', 'product-images', 'f', '5242880', '{image/jpeg,image/png,image/webp}') on conflict (id) do nothing;
