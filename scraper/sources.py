"""The only starting URLs the scraper may visit."""
from dataclasses import dataclass


@dataclass(frozen=True)
class Source:
    key: str
    name: str
    url: str
    question: str
    listing: bool = False  # True: follow the ads linked from this page
    has_usernames: bool = False


SOURCES = [
    Source("divar", "دیوار: کرایه لباس تهران",
           "https://divar.ir/s/tehran/list/%DA%A9%D8%B1%D8%A7%DB%8C%D9%87-%D9%84%D8%A8%D8%A7%D8%B3",
           "چند آگهی شخصی است و چند تا مزون؟ قیمت و ودیعه؟", listing=True),
    Source("ejarestan", "اجارستان: اجاره لباس تهران",
           "https://www.ejarestan.ir/s/tehran/dress-rental",
           "قیمت، ودیعه و نوع آگهی‌دهنده؟", listing=True),
    Source("vestaro-profile", "معرفی وستارو در اکوسیستم",
           "https://ecosystem.ir/legal/1342/", "مدل کار وستارو چه بوده؟"),
    Source("vestaro", "سایت احتمالی وستارو",
           "https://vestaro.ir/", "سایت هنوز فعال است؟"),
    Source("komodaa-bazaar", "کمدا در کافه‌بازار",
           "https://cafebazaar.ir/app/com.komodaa.app", "امتیاز، به‌روزرسانی و نظر منفی؟",
           has_usernames=True),
    Source("komodaa-virgool", "معرفی کمدا در ویرگول",
           "https://virgool.io/@tiksmart/%D9%85%D8%B9%D8%B1%D9%81%DB%8C-%D8%A7%D8%B3%D8%AA%D8%A7%D8%B1%D8%AA%D8%A7%D9%BE-%DA%A9%D9%85%D8%AF%D8%A7-q4m1wivimnwp",
           "پرداخت و کارمزد چطور است؟"),
    Source("mehr", "گزارش خبرگزاری مهر",
           "https://www.mehrnews.com/news/6628202/%D8%B4%DB%8C%DA%A9-%D9%BE%D9%88%D8%B4%DB%8C-%D8%A7%D8%AC%D8%A7%D8%B1%D9%87-%D8%A7%DB%8C",
           "تاریخ گزارش و عدد ۸۰۰ هزار تومان درست است؟"),
    Source("ninisite", "تاپیک کرایه لباس در نی‌نی‌سایت",
           "https://www.ninisite.com/discussion/topic/13810294/%DA%A9%D8%B1%D8%A7%DB%8C%D9%87-%D9%84%D8%A8%D8%A7%D8%B3-%D9%85%D8%AC%D9%84%D8%B3%DB%8C",
           "کاربرها از چه چیز اجاره شکایت دارند؟", has_usernames=True),
]
