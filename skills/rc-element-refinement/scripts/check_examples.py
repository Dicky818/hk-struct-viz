"""重算 references/ 的固定教學輸入；不是 RC 設計求解器。從 Skill 目錄執行。"""
from decimal import Decimal as D


def check(label, value, expected, unit):
    if value != D(expected):
        raise ValueError(f'{label}: expected {expected}, got {value} {unit}')
    print(f'{label}: {value:f} {unit}')


def beam():
    area = D('.30') * (D('.75') - D('.16')) + D('.16') * D('3.30')
    sw = area * D('24.5')
    gk = sw + D('5')
    wd = D('1.4') * gk + D('1.6') * D('3')
    check('Beam A_sw', area, '.705', 'm²')
    check('Beam self-weight', sw, '17.2725', 'kN/m')
    check('Beam g_k', gk, '22.2725', 'kN/m')
    check('Beam w_d', wd, '35.9815', 'kN/m')
    check('Beam w_applied, extra −10', wd - 10, '25.9815', 'kN/m')


def slab():
    sw = D('.160') * D('24.5')
    gk = sw + D('2')
    nd = D('1.4') * gk + D('1.6') * D('3')
    width, span = D('1.0'), D('4.0')
    w_strip = nd * width
    check('Slab self-weight', sw, '3.920', 'kPa')
    check('Slab g_k', gk, '5.920', 'kPa')
    check('Slab n_d', nd, '13.088', 'kPa')
    check('Slab w_strip', w_strip, '13.088', 'kN/m')
    check('Slab M per unit width', w_strip * span**2 / 8 / width, '26.176', 'kNm/m')
    check('Slab n_d, self-weight off', D('1.4') * 2 + D('1.6') * 3, '7.600', 'kPa')
    r = D('6.0') / D('4.8')
    t = (r - D('1.2')) / (D('1.3') - D('1.2'))
    check('Slab interpolated coefficient', D('.042') + t * (D('.046') - D('.042')), '.044', '—')


def column():
    loads = [(D('600'), D('.05'), D('-.12')), (D('400'), D('.08'), D('.04'))]
    def actions(rows):
        return sum(f for f, x, y in rows), sum(f*y for f, x, y in rows), sum(f*x for f, x, y in rows)
    for kind, rows, targets in [('original', loads, ('1000', '-56', '62')),
                                ('mirrored x', [(f, -x, y) for f, x, y in loads], ('1000', '-56', '-62'))]:
        for symbol, unit, actual, expected in zip(('N', 'Mx', 'My'), ('kN', 'kNm', 'kNm'), actions(rows), targets):
            check(f'Column {kind} {symbol}', actual, expected, unit)


if __name__ == '__main__':
    beam()
    slab()
    column()
    print('PASS: three illustrative fixtures; no application or code compliance checks performed.')
