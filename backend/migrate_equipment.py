#!/usr/bin/env python3
# -*- coding: utf-8 -*-
import re
import psycopg2
from datetime import datetime

# Category mapping
CATEGORY_MAP = {
    'dt': 'DESKTOP',
    'mo': 'MONITOR',
    'no': 'NOTEBOOK',
    'pj': 'PROJECTOR',
    'hp': 'PHONE',
    'pr': 'PRINTER',
    'us': 'USB_HUB',  # USB 허브 (없으면 ETC로)
    'et': 'ETC',
}

# Database connection
conn = psycopg2.connect(
    host='localhost',
    port=5432,
    database='groupware',
    user='groupware',
    password='groupware123'
)
conn.autocommit = False
cur = conn.cursor()

# Read SQL file with proper encoding
sql_file = '/app/dztw-groupware/file/itmes.sql'

# Try different encodings
encodings = ['cp949', 'euc-kr', 'utf-8', 'iso-8859-1']
content = None

for encoding in encodings:
    try:
        with open(sql_file, 'r', encoding=encoding) as f:
            content = f.read()
            print(f"Successfully read file with {encoding} encoding")
            break
    except Exception as e:
        print(f"Failed to read with {encoding}: {e}")
        continue

if content is None:
    print("Failed to read file with any encoding, using utf-8 with errors='ignore'")
    with open(sql_file, 'r', encoding='utf-8', errors='ignore') as f:
        content = f.read()

# Extract INSERT statements
pattern = r"Insert into INSIDE\.ITEMS \(ITEM_NO,SORT,MAKER,MODEL,P_DATE,SSD,BUYER,I_O,MEMO,DISCARD,REASON,DIS_DATE,CONFIRM_MEMO,CONFIRM_DATE\) values \(([^)]+)\);"
matches = re.findall(pattern, content, re.IGNORECASE)

print(f"Found {len(matches)} equipment records")

equipment_inserted = 0
history_inserted = 0
skipped = 0

for match in matches:
    # Use regex to extract values more reliably
    value_pattern = r"'([^']*)'|(\d+)|null"
    value_matches = re.findall(value_pattern, match, re.IGNORECASE)

    values = []
    for vm in value_matches:
        if vm[0]:  # String value
            values.append(vm[0] if vm[0] else None)
        elif vm[1]:  # Numeric value
            values.append(vm[1])
        else:  # null
            values.append(None)

    # Ensure we have enough values
    while len(values) < 14:
        values.append(None)

    item_no, sort, maker, model, p_date, ssd, buyer, i_o, memo, discard, reason, dis_date, confirm_memo, confirm_date = values[:14]

    # Map SORT to category
    sort_key = sort.strip().lower() if sort else 'et'
    category = CATEGORY_MAP.get(sort_key, 'ETC')

    # Parse purchase date
    purchase_date = None
    if p_date and p_date != 'null':
        try:
            purchase_date = datetime.strptime(p_date, '%Y-%m-%d').date()
        except:
            pass

    # Determine status: DISCARD=1 -> DISPOSED, else -> STOCK
    try:
        discard_val = int(discard) if discard else 0
    except:
        discard_val = 0

    status = 'DISPOSED' if discard_val == 1 else 'STOCK'

    # Clean equipment number (uppercase)
    equipment_number = item_no.upper() if item_no else None

    if not equipment_number:
        skipped += 1
        continue

    try:
        # Insert equipment
        cur.execute("""
            INSERT INTO equipments (equipment_number, category, manufacturer, model_name, purchaser, purchase_date, status, memo, created_at, updated_at, created_by, updated_by)
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s, NOW(), NOW(), 'migration', 'migration')
            RETURNING id
        """, (equipment_number, category, maker, model, buyer, purchase_date, status, memo))

        equipment_id = cur.fetchone()[0]
        equipment_inserted += 1

        # If disposed, create history record
        if status == 'DISPOSED' and discard_val == 1:
            # Parse dispose date
            dispose_date = None
            if dis_date and dis_date != 'null':
                try:
                    dispose_date = datetime.strptime(dis_date, '%Y-%m-%d').date()
                except:
                    dispose_date = purchase_date  # Fallback to purchase date

            if not dispose_date:
                dispose_date = datetime.now().date()

            cur.execute("""
                INSERT INTO equipment_history (equipment_id, action_type, action_date, reason, notes, created_at, created_by)
                VALUES (%s, %s, %s, %s, %s, NOW(), 'migration')
            """, (equipment_id, 'DISPOSE', dispose_date, reason, memo))

            history_inserted += 1

        if equipment_inserted % 50 == 0:
            print(f"Processed {equipment_inserted} equipment...")

    except Exception as e:
        print(f"Error processing {equipment_number}: {e}")
        skipped += 1
        continue

# Commit transaction
conn.commit()

print(f"\n=== Migration Complete ===")
print(f"Equipment inserted: {equipment_inserted}")
print(f"History records inserted: {history_inserted}")
print(f"Skipped: {skipped}")

# Close connection
cur.close()
conn.close()
