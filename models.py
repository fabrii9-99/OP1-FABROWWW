import pandas as pd
from datetime import datetime

DF = None


def load_data(csv_path):
    global DF
    DF = pd.read_csv(csv_path)
    DF.columns = [c.strip() for c in DF.columns]

    if 'OrderDate' in DF.columns:
        DF['OrderDate'] = pd.to_datetime(DF['OrderDate'], errors='coerce')
        DF['Year'] = DF['OrderDate'].dt.year

    numeric_cols = ['Sales', 'Profit', 'Discount', 'Quantity']
    for col in numeric_cols:
        if col in DF.columns:
            DF[col] = pd.to_numeric(DF[col], errors='coerce').fillna(0)

    DF.fillna('', inplace=True)


def _filter_df(year=None, region=None, category=None, segment=None):
    df = DF.copy()

    if year:
        df = df[df['Year'] == int(year)]
    if region:
        df = df[df['Region'] == region]
    if category:
        df = df[df['Category'] == category]
    if segment:
        df = df[df['Segment'] == segment]

    return df


def get_total_orders():
    return len(DF)


def get_kpis(year=None, region=None, category=None, segment=None):
    df = _filter_df(year, region, category, segment)

    total_sales = round(df['Sales'].sum(), 2)
    total_profit = round(df['Profit'].sum(), 2)
    total_orders = df['OrderID'].nunique()
    margin = round((total_profit / total_sales) * 100, 2) if total_sales > 0 else 0

    return {
        'total_sales': float(total_sales),
        'total_profit': float(total_profit),
        'total_orders': int(total_orders),
        'margin': margin,
    }


def get_sales_by_category(year=None, region=None, category=None, segment=None):
    df = _filter_df(year, region, category, segment)

    grouped = df.groupby('Category')['Sales'].sum().sort_values(ascending=False)

    return {
        'labels': grouped.index.tolist(),
        'data': [round(float(x), 2) for x in grouped.values]
    }


def get_profit_by_region(year=None, region=None, category=None, segment=None):
    df = _filter_df(year, region, category, segment)

    grouped = df.groupby('Region')['Profit'].sum().sort_values(ascending=False)

    return {
        'labels': grouped.index.tolist(),
        'data': [round(float(x), 2) for x in grouped.values]
    }


def get_monthly_sales(year=None, region=None, category=None, segment=None):
    df = _filter_df(year, region, category, segment)

    if df.empty:
        return {'labels': [], 'data': []}

    grouped = df.groupby(df['OrderDate'].dt.to_period('M'))['Sales'].sum()

    labels = [str(x) for x in grouped.index]
    data = [round(float(x), 2) for x in grouped.values]

    return {'labels': labels, 'data': data}


def get_top10_products(year=None, region=None, category=None, segment=None):
    df = _filter_df(year, region, category, segment)

    grouped = df.groupby('ProductName')['Sales'].sum().sort_values(ascending=False).head(10)

    labels = [x[:30] + '…' if len(x) > 30 else x for x in grouped.index]

    return {
        'labels': labels,
        'data': [round(float(x), 2) for x in grouped.values]
    }


def get_tabla_paginada(year=None, region=None, category=None, segment=None,
                       start=0, length=25, search='', order_col=6, order_dir='desc'):

    df = _filter_df(year, region, category, segment)

    if search:
        search = search.lower()
        df = df[
            df.astype(str).apply(
                lambda row: row.str.lower().str.contains(search).any(), axis=1
            )
        ]

    total_filtered = len(df)

    columns = ['OrderID', 'OrderDate', 'CustomerName', 'Region',
               'Category', 'ProductName', 'Sales', 'Profit']

    sort_col = columns[order_col] if order_col < len(columns) else 'Sales'

    df = df.sort_values(by=sort_col, ascending=(order_dir != 'desc'))

    page = df.iloc[start:start + length]

    data = []
    for _, row in page.iterrows():
        data.append({
            'id': int(_),
            'order_id': str(row.get('OrderID', '')),
            'order_date': str(row.get('OrderDate', ''))[:10],
            'customer_name': str(row.get('CustomerName', '')),
            'region': str(row.get('Region', '')),
            'category': str(row.get('Category', '')),
            'sub_category': str(row.get('Sub-Category', '')),
            'product_name': str(row.get('ProductName', '')),
            'segment': str(row.get('Segment', '')),
            'sales': round(float(row.get('Sales', 0)), 2),
            'profit': round(float(row.get('Profit', 0)), 2),
            'discount': round(float(row.get('Discount', 0)), 4),
        })

    return {
        'data': data,
        'recordsFiltered': total_filtered
    }


def get_filter_options():
    years = sorted([int(y) for y in DF['Year'].dropna().unique().tolist()])

    return {
        'years': years,
        'regions': sorted(DF['Region'].dropna().unique().tolist()),
        'categories': sorted(DF['Category'].dropna().unique().tolist()),
        'segments': sorted(DF['Segment'].dropna().unique().tolist()),
    }
