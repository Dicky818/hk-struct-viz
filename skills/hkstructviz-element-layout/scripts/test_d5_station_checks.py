#!/usr/bin/env python3
"""Deterministic tests for strict station parsing; browser checks remain independent."""
import unittest
from d5_station_checks import action, numeric, expected, Station, RAW_TOL, DISPLAY_TOL

class StrictActions(unittest.TestCase):
    def test_equivalent_moment_units(self):
        for text in ['M=33.75 kN·m', ' M = +33.750 kN × m ', 'M=33.75 kNm', 'M=33.75 kN*m']:
            self.assertTrue(action(text, 'M')['ok'], text)

    def test_force_units_and_signs(self):
        for text in ['V=-15.00 kN', 'V=−15.0 kN', 'V=+15 kN']:
            self.assertTrue(action(text, 'V')['ok'], text)
        self.assertEqual(action('N=−100.00 kN (+C/−T)','N')['value'], -100)

    def test_missing_moment_length(self):
        self.assertFalse(action('M=33.75 kN','M')['ok'])

    def test_per_length_per_area_and_garbage(self):
        for key in 'MVN':
            for text in [f'{key}=15 kN/m',f'{key}=15 kN/m²',f'{key}=15 kN/mm2',f'{key}=15 kN trailing',f'x {key}=15 kN',f'{key}=NaN kN',f'{key}=[15,15] kN']:
                self.assertFalse(action(text,key)['ok'],text)

    def test_raw_is_strict_finite(self):
        for text in [None,'','15 kN','NaN','Infinity','1e3',' 15']:
            with self.assertRaises(ValueError):numeric(text)
        self.assertEqual(numeric('-100.0000001'),-100.0000001)

    def test_expected_independent_mechanics(self):
        left=expected('QA-UDL',1.5);right=expected('QA-UDL',4.5);half=expected('QA-HALF',1.5)
        self.assertEqual((left['M'],left['V'],left['N']),(33.75,15,100))
        self.assertEqual((right['M'],right['V'],right['N']),(33.75,-15,100))
        self.assertEqual((half['M'],half['V'],half['N']),(16.875,7.5,-100))
        self.assertEqual(left['world'],[-1.5,0,0]);self.assertEqual(right['world'],[1.5,0,0])
        self.assertEqual((left['index'],right['index']),(16,48))

    def test_units_raw_visible_error(self):
        station=Station(None,None)
        s={'actions':{k:{'raw':15,'visible':action(f'{k}=15.00 '+('kN·m' if k=='M' else 'kN'),k)} for k in 'MVN'}}
        self.assertTrue(station.units_ok(s))
        s['actions']['V']['visible']=action('V=-15.00 kN','V')
        self.assertFalse(station.units_ok(s))

    def test_half_rounding_and_tolerance(self):
        self.assertLessEqual(abs(action('M=16.88 kN·m','M')['value']-expected('QA-HALF',1.5)['M']),DISPLAY_TOL)
        self.assertGreater(abs(16.89-expected('QA-HALF',1.5)['M']),DISPLAY_TOL)
        self.assertEqual(RAW_TOL,.0001)

if __name__=='__main__':unittest.main()
