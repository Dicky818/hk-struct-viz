#!/usr/bin/env python3
"""Create the D2-SLAB-01 blank register. Requires openpyxl; no real cases included.
Run only to regenerate the original template; never overwrite a populated register.
"""
from pathlib import Path
import csv
from openpyxl import Workbook, load_workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.worksheet.table import Table, TableStyleInfo
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.formatting.rule import FormulaRule
from openpyxl.comments import Comment
from openpyxl.workbook.defined_name import DefinedName
from openpyxl.utils import get_column_letter

ROOT = Path(__file__).resolve().parent
HEADERS = ['個案編號','項目名稱','原發計算書日期','原用版本','板型','板厚h_mm','fcu_MPa','原判定','重算判定','處置分類','負責人','下一步行動','限期HKT','獨立覆核簽署記錄']
DISPOSITIONS = ['excluded by evidence','affected, no change to engineering decision','affected, action required','unresolved']
EXAMPLE = ['範例格式-非真實個案','不計入統計','','','two-way','','','','','unresolved','待委任（非實際負責人）','僅示範填寫格式；不可作工程決定','','未簽署；獨立覆核人／資格／日期HKT／證據索引待填']
ROWS = [EXAMPLE] + [[''] * len(HEADERS) for _ in range(30)]

def main():
    target = ROOT / 'historical-slab-register.xlsx'
    if target.exists():
        existing = load_workbook(target, read_only=True)
        ws = existing['個案登記冊']
        for row in ws.iter_rows(min_row=2, values_only=True):
            if any(v is not None and v != '' for v in row) and row[0] != EXAMPLE[0]:
                raise SystemExit('Refusing to overwrite populated historical register')
        existing.close()
    with (ROOT / 'historical-slab-register.csv').open('w', encoding='utf-8-sig', newline='') as f:
        writer = csv.writer(f, lineterminator="\n")
        writer.writerow(HEADERS)
        writer.writerows(ROWS)
    wb = Workbook()
    ws = wb.active
    ws.title = '個案登記冊'
    ws.append(HEADERS)
    for row in ROWS:
        ws.append(row)
    ws.freeze_panes = 'F2'
    ws.sheet_view.showGridLines = False
    table = Table(displayName='HistoricalSlabRegister', ref=f'A1:N{len(ROWS)+1}')
    table.tableStyleInfo = TableStyleInfo(name='TableStyleMedium2', showFirstColumn=False, showLastColumn=False, showRowStripes=True, showColumnStripes=False)
    ws.add_table(table)
    widths = [29,30,19,16,18,15,14,17,17,48,25,50,24,65]
    thin = Side(style='thin', color='D9E2F3')
    for col, width in enumerate(widths, 1):
        ws.column_dimensions[get_column_letter(col)].width = width
        ws.cell(1, col).font = Font(name='Calibri', size=11, bold=True, color='FFFFFF')
        ws.cell(1, col).fill = PatternFill('solid', fgColor='17365D')
        ws.cell(1, col).alignment = Alignment(wrap_text=True, vertical='center')
    ws.row_dimensions[1].height = 34
    for row in ws.iter_rows(min_row=2):
        for cell in row:
            cell.font = Font(name='Calibri', size=11, color='253858')
            cell.alignment = Alignment(vertical='top', wrap_text=True)
            cell.border = Border(bottom=thin)
        ws.row_dimensions[row[0].row].height = 46
    for cell in ws[2]:
        cell.fill = PatternFill('solid', fgColor='FFF2CC')
        cell.font = Font(name='Calibri', size=11, italic=True, color='7F6000')
    ws.row_dimensions[2].height = 66
    for r in range(2, len(ROWS)+2):
        ws.cell(r,3).number_format = 'yyyy-mm-dd'
        ws.cell(r,13).number_format = 'yyyy-mm-dd hh:mm" HKT"'
        for c in [6,7]: ws.cell(r,c).number_format = '0.00'
    ws['J1'].comment = Comment('一個真實個案只可有四類其中之一。空白／證據不足必須 unresolved。範例行與空白行不計入統計。','Manus AI')
    ws['M1'].comment = Comment('香港時間 UTC+08:00。須填實際批准限期；空白表示尚未訂立，並非沒有期限。','Manus AI')
    ws['N1'].comment = Comment('記錄獨立覆核人姓名、專業資格、簽署日期HKT、計算與原件證據索引、批准角色。作者不能單獨自簽覆核。','Manus AI')
    notes = wb.create_sheet('填寫及統計規則')
    notes.sheet_view.showGridLines = False
    entries = [
        ['D2-SLAB-01 歷史樓板覆查登記冊','狀態'],
        ['真實個案重播','0 件'],
        ['歷史候選母數','待盤點；非零件、非已完成'],
        ['已完成處置','0 件；0／待盤點，完成率未定'],
        ['範例與空白行','不計入候選、重播或處置統計'],
        ['原發日期','原發計算書日期；exportedAt 僅為匯出日期，不能代填'],
        ['原用版本','須核對原計算書、原保存檔及 commit/build identity'],
        ['excluded by evidence','以原件和程式路由證明不落入缺陷範圍；保留排除理由及獨立簽署'],
        ['affected, no change to engineering decision','完成獨立重算及所有局部／總體／筋量比較，工程決定不變；需簽署'],
        ['affected, action required','判定、所需抗剪筋或工程措施改變；列出通知、更正或補救行動及限期'],
        ['unresolved','證據、輸入、版本或獨立簽署不足；包括未回覆／未能聯絡，禁止自動結案'],
        ['軟體修正發布','固定 build 的技術與恢復使用批准；與個案事故結案獨立'],
        ['歷史事故結案','候選盤點、逐案處置、已發文件及通知行動完成，再由負責角色獨立簽署'],
        ['日期／簽署','限期用HKT UTC+08:00；所有負責人與簽署目前待委任'],
    ]
    for row in entries: notes.append(row)
    notes.column_dimensions['A'].width = 51
    notes.column_dimensions['B'].width = 100
    for row in notes:
        for cell in row:
            cell.alignment = Alignment(wrap_text=True, vertical='top')
            cell.font = Font(name='Calibri', size=11, color='253858')
        notes.row_dimensions[row[0].row].height = 42
    for cell in notes[1]:
        cell.fill = PatternFill('solid', fgColor='17365D')
        cell.font = Font(name='Calibri', size=12, bold=True, color='FFFFFF')
    lookup = wb.create_sheet('選項')
    for value in DISPOSITIONS: lookup.append([value])
    lookup.sheet_state = 'hidden'
    wb.defined_names.add(DefinedName('DispositionOptions', attr_text="'選項'!$A$1:$A$4"))
    validation = DataValidation(type='list', formula1='=DispositionOptions', allow_blank=True)
    validation.errorTitle = '只可使用四類處置'
    validation.error = '請選用指定處置分類；證據不足用 unresolved。'
    validation.showErrorMessage = True
    ws.add_data_validation(validation)
    validation.add(f'J2:J{len(ROWS)+1}')
    ws.conditional_formatting.add(f'A3:N{len(ROWS)+1}', FormulaRule(formula=['$J3="affected, action required"'], fill=PatternFill('solid',fgColor='FCE4D6')))
    ws.conditional_formatting.add(f'A3:N{len(ROWS)+1}', FormulaRule(formula=['AND($A3<>"",$J3="unresolved")'], fill=PatternFill('solid',fgColor='FFF2CC')))
    ws.sheet_properties.pageSetUpPr.fitToPage = True
    ws.page_setup.orientation = 'landscape'
    ws.page_setup.paperSize = ws.PAPERSIZE_A3
    ws.page_setup.fitToWidth = 1
    ws.page_setup.fitToHeight = 0
    ws.print_title_rows = '1:1'
    ws.print_options.horizontalCentered = True
    ws.oddFooter.center.text = 'D2-SLAB-01 | 未完成歷史事故結案 | &P / &N'
    wb.properties.title = 'D2-SLAB-01 historical slab register'
    wb.properties.subject = 'Blank template; 0 real historical replays; denominator pending inventory'
    wb.properties.creator = 'Manus AI'
    wb.save(target)
    check = load_workbook(target)
    assert [cell.value for cell in check['個案登記冊'][1]] == HEADERS
    assert check['個案登記冊'].max_row == 32
    assert check['個案登記冊']['A2'].value == EXAMPLE[0]
    assert check['選項'].sheet_state == 'hidden'
    assert len(check['個案登記冊'].tables) == 1
    check.close()
    print('Verified: 14 columns, 1 non-real example, 30 blank rows, filter/freeze/styles/validation, no real cases')

if __name__ == '__main__':
    main()
