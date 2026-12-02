import unittest
from datetime import date

from scorecard import FIRST, PRE, append, digest, fit, profile, stable


class EvidenceTests(unittest.TestCase):
    def test_complete_zero_and_missing_tuesday(self):
        from datetime import timedelta
        data={(1,"SKU",PRE+timedelta(days=i)):([0,0,0],[]) for i in range(28)}
        weekdays,weeks=profile(data,(1,"SKU"))
        self.assertEqual(weekdays[1]["mean"],[0,0,0])
        self.assertEqual(weeks,[0,0,0,0])
        del data[1,"SKU",date(2026,11,3)]
        self.assertIsNone(profile(data,(1,"SKU"))[0][1]["mean"])

    def test_fit_uses_weekly_shapes_and_known_unchanged_price(self):
        self.assertEqual(fit([4,8,4,8],[8,16,8,16]),0)
        self.assertGreater(fit([0,8,4,8],[8,16,8,16]),0.35)
        history={"opening":22,"events":[["2026-12-01",23]]}
        self.assertTrue(stable(history,FIRST))
        self.assertFalse(stable(history,date(2026,12,1)))

    def test_append_preserves_assignment_and_excludes_overlap(self):
        day=date(2026,12,1)
        weekdays=[{"mean":[2,20,8],"flags":[]}] * 7
        cohort=[{"store":1,"sku":"A","effective":"2026-11-30","new":11,"weekdays":weekdays,
                 "control":{"store":2,"sku":"A","weekdays":weekdays,"opening":10}}]
        spec={"method":"weekday-gp-volume-control-v1","cohort":cohort}
        report={"asOf":"2026-11-30","spec":spec,"fingerprint":digest(spec),"days":[]}
        data={(1,"A",day):([3,33,12],[]),(2,"A",day):([4,40,16],["Flyer or points offer"])}
        history={(1,"A"):{"opening":10,"events":[]},(2,"A"):{"opening":10,"events":[]}}
        append(report,data,history,day,day)
        self.assertIsNone(report["days"][0]["model"])
        self.assertEqual(report["days"][0]["actual"],[3,33,12])
        self.assertIn("Control contaminated or unavailable",report["days"][0]["flags"])
        with self.assertRaises(ValueError):
            append(report,data,history,day,day)
        cohort[0]["new"]=12
        with self.assertRaisesRegex(ValueError,"specification changed"):
            append(report,data,history,date(2026,12,2),date(2026,12,2))


if __name__=="__main__":
    unittest.main()
