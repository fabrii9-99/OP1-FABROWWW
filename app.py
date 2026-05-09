from flask import Flask, render_template, jsonify, request
from config import Config
from models import (
    load_data,
    get_total_orders,
    get_kpis,
    get_sales_by_category,
    get_profit_by_region,
    get_monthly_sales,
    get_top10_products,
    get_tabla_paginada,
    get_filter_options,
)

app = Flask(__name__)
app.config.from_object(Config)

# Cargar CSV en memoria
load_data(app.config['CSV_PATH'])


def _f():
    return {
        'year': request.args.get('year') or None,
        'region': request.args.get('region') or None,
        'category': request.args.get('category') or None,
        'segment': request.args.get('segment') or None,
    }


@app.route('/')
def dashboard():
    options = get_filter_options()
    total = get_total_orders()
    return render_template('dashboard.html', options=options, total=total)


@app.route('/detalle')
def detalle():
    options = get_filter_options()
    return render_template('detalle.html', options=options)


@app.route('/api/kpis')
def api_kpis():
    return jsonify(get_kpis(**_f()))


@app.route('/api/sales-category')
def api_sales_category():
    return jsonify(get_sales_by_category(**_f()))


@app.route('/api/profit-region')
def api_profit_region():
    return jsonify(get_profit_by_region(**_f()))


@app.route('/api/monthly-sales')
def api_monthly_sales():
    return jsonify(get_monthly_sales(**_f()))


@app.route('/api/top10-products')
def api_top10():
    return jsonify(get_top10_products(**_f()))


@app.route('/api/tabla')
def api_tabla():
    f = _f()
    draw = int(request.args.get('draw', 1))
    start = int(request.args.get('start', 0))
    length = int(request.args.get('length', 25))
    search = request.args.get('search[value]', '').strip()
    order_col = int(request.args.get('order[0][column]', 6))
    order_dir = request.args.get('order[0][dir]', 'desc')

    result = get_tabla_paginada(
        **f,
        start=start,
        length=length,
        search=search,
        order_col=order_col,
        order_dir=order_dir
    )

    return jsonify({
        'draw': draw,
        'recordsTotal': get_total_orders(),
        'recordsFiltered': result['recordsFiltered'],
        'data': result['data'],
    })


@app.route('/api/filter-options')
def api_filter_options():
    return jsonify(get_filter_options())


if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5000)
