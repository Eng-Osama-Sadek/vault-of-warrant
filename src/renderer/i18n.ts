import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'

const resources = {
  ar: {
    translation: {
      app: {
        name: 'خزنة الضبطية',
        tagline: 'أرشيف ذكي لحالات سرقة التيار'
      },
      nav: {
        dashboard: 'لوحة التحكم',
        addCase: 'إضافة حالة',
        cases: 'الحالات',
        search: 'البحث',
        backup: 'النسخ الاحتياطي',
        audit: 'سجل العمليات',
        settings: 'الإعدادات',
        logout: 'تسجيل الخروج'
      },
      auth: {
        login: 'تسجيل الدخول',
        username: 'اسم المستخدم',
        password: 'كلمة المرور',
        displayName: 'الاسم المعروض',
        setupTitle: 'إنشاء حساب المدير',
        setupHint: 'أول تشغيل — أنشئ حساب المدير للمتابعة',
        loginBtn: 'دخول',
        setupBtn: 'إنشاء الحساب',
        locked: 'الجلسة مقفلة',
        unlock: 'إلغاء القفل',
        wrong: 'بيانات الدخول غير صحيحة',
        desktopRequired: 'افتح التطبيق من خزنة الضبطية.exe لتسجيل الدخول. صفحة المتصفح لا تستطيع الاتصال بقاعدة البيانات المحلية.'
      },
      common: {
        save: 'حفظ',
        cancel: 'إلغاء',
        delete: 'حذف',
        confirm: 'تأكيد',
        close: 'إغلاق',
        next: 'التالي',
        back: 'السابق',
        loading: 'جارٍ التحميل…',
        empty: 'لا توجد بيانات',
        search: 'بحث',
        searchPlaceholder: 'اسم، رقم قومي، رقم محضر…',
        yes: 'نعم',
        no: 'لا',
        error: 'حدث خطأ',
        retry: 'إعادة المحاولة',
        required: 'مطلوب',
        optional: 'اختياري',
        all: 'الكل',
        of: 'من',
        actions: 'إجراءات',
        filters: 'فلاتر',
        reset: 'إعادة ضبط',
        export: 'تصدير',
        print: 'طباعة',
        download: 'تحميل',
        upload: 'رفع'
      },
      dashboard: {
        total: 'إجمالي الحالات',
        notUploaded: 'لم تُرفع',
        uploaded: 'تم رفعها',
        repeat: 'متكررون',
        newThisWeek: 'جديدة هذا الأسبوع',
        repeatList: 'أكثر المتكررين',
        cases: 'حالات'
      },
      cases: {
        title: 'الحالات',
        grid: 'شبكة',
        table: 'جدول',
        noCases: 'لا توجد حالات بعد',
        openCase: 'عرض التفاصيل',
        markUploaded: 'تأكيد الرفع',
        markNotUploaded: 'إلغاء حالة الرفع',
        uploaded: 'تم الرفع',
        notUploaded: 'لم يُرفع',
        returnHistory: 'سجل سابق لهذا الشخص',
        printSummary: 'طباعة ملخص'
      },
      addCase: {
        step1: 'البيانات',
        step2: 'الملفات',
        step3: 'المراجعة',
        accusedName: 'اسم المتهم',
        nationalId: 'الرقم القومي',
        incidentDate: 'تاريخ الواقعة',
        policeReport: 'رقم المحضر',
        location: 'العنوان/الجهة',
        notes: 'ملاحظات',
        uploadStatus: 'حالة الرفع',
        uploadRef: 'رقم مرجعي',
        dropFiles: 'اسحب الملفات هنا أو اضغط للاختيار',
        addMore: 'إضافة المزيد',
        dedupTitle: 'فحص التكرار',
        dedupClean: 'لم يتم رصد تكرار',
        dedupWarn: 'يوجد تكرار محتمل',
        allowOverride: 'السماح على مسؤوليتي',
        overrideReason: 'سبب السماح (10 أحرف على الأقل)',
        confirmQuestion: 'هل هذا الفيديو يخص واقعة بتاريخ {{date}}؟',
        save: 'حفظ الحالة',
        hint: 'ملاحظة: وجود نفس الرقم القومي بتاريخ مختلف لا يمنع الحفظ.',
        fileKind: 'نوع الملف',
        progress: 'جارٍ المعالجة…'
      },
      dedup: {
        exact: 'تطابق بايت-لبايت',
        near: 'تشابه بصري عالٍ',
        logical: 'نفس الرقم وتاريخ الواقعة',
        returning: 'سجل سابق'
      },
      backup: {
        title: 'النسخ الاحتياطي',
        create: 'إنشاء نسخة',
        verify: 'فحص نسخة',
        restore: 'استرجاع',
        path: 'مسار الحفظ',
        pickPath: 'اختيار ملف',
        integrity: 'سلامة الملفات',
        done: 'تمت العملية',
        warning:
          'الاستعادة تعيد ملفات القرص فقط. لاستبدال قاعدة البيانات أغلق التطبيق وانسخ vault.db من داخل ملف النسخة يدويًا.'
      },
      audit: {
        title: 'سجل العمليات',
        action: 'الإجراء',
        actor: 'المستخدم',
        entity: 'الكيان',
        when: 'الوقت'
      },
      settings: {
        title: 'الإعدادات',
        language: 'اللغة',
        theme: 'المظهر',
        dark: 'داكن',
        light: 'فاتح',
        system: 'النظام',
        storage: 'مسار التخزين',
        maxSize: 'الحد الأقصى لحجم الملف (MB)',
        lockoutAttempts: 'محاولات القفل',
        lockoutMinutes: 'مدة القفل (دقائق)',
        idleMinutes: 'قفل الخمول (دقائق)',
        nearDup: 'حساسية التشابه (0-20)',
        users: 'المستخدمون',
        addUser: 'إضافة مستخدم',
        role: 'الدور',
        active: 'مُفعّل',
        changePassword: 'تغيير كلمة المرور',
        saved: 'تم الحفظ'
      },
      command: {
        placeholder: 'اكتب أمرًا أو ابحث…',
        openDashboard: 'لوحة التحكم',
        addCase: 'إضافة حالة جديدة',
        openCases: 'فتح الحالات',
        openSearch: 'بحث متقدم',
        openBackup: 'النسخ الاحتياطي',
        openSettings: 'الإعدادات',
        lockNow: 'قفل الجلسة الآن',
        switchTheme: 'تبديل المظهر',
        switchLang: 'تبديل اللغة'
      }
    }
  },
  en: {
    translation: {
      app: {
        name: 'Vault-of-Warrant',
        tagline: 'Smart archive for electrical theft cases'
      },
      nav: {
        dashboard: 'Dashboard',
        addCase: 'Add Case',
        cases: 'Cases',
        search: 'Search',
        backup: 'Backup',
        audit: 'Audit Log',
        settings: 'Settings',
        logout: 'Logout'
      },
      auth: {
        login: 'Sign in',
        username: 'Username',
        password: 'Password',
        displayName: 'Display name',
        setupTitle: 'Create Admin Account',
        setupHint: 'First run — create an admin account to continue',
        loginBtn: 'Sign in',
        setupBtn: 'Create account',
        locked: 'Session locked',
        unlock: 'Unlock',
        wrong: 'Invalid credentials',
        desktopRequired: 'Open Vault of Warrant.exe to sign in. The browser page cannot access the local database.'
      },
      common: {
        save: 'Save',
        cancel: 'Cancel',
        delete: 'Delete',
        confirm: 'Confirm',
        close: 'Close',
        next: 'Next',
        back: 'Back',
        loading: 'Loading…',
        empty: 'No data',
        search: 'Search',
        searchPlaceholder: 'Name, national ID, report number…',
        yes: 'Yes',
        no: 'No',
        error: 'An error occurred',
        retry: 'Retry',
        required: 'Required',
        optional: 'Optional',
        all: 'All',
        of: 'of',
        actions: 'Actions',
        filters: 'Filters',
        reset: 'Reset',
        export: 'Export',
        print: 'Print',
        download: 'Download',
        upload: 'Upload'
      },
      dashboard: {
        total: 'Total cases',
        notUploaded: 'Not uploaded',
        uploaded: 'Uploaded',
        repeat: 'Repeat offenders',
        newThisWeek: 'New this week',
        repeatList: 'Top repeat offenders',
        cases: 'cases'
      },
      cases: {
        title: 'Cases',
        grid: 'Grid',
        table: 'Table',
        noCases: 'No cases yet',
        openCase: 'Open details',
        markUploaded: 'Mark uploaded',
        markNotUploaded: 'Mark not uploaded',
        uploaded: 'Uploaded',
        notUploaded: 'Not uploaded',
        returnHistory: 'Prior history for this person',
        printSummary: 'Print summary'
      },
      addCase: {
        step1: 'Basic info',
        step2: 'Files',
        step3: 'Review',
        accusedName: 'Accused name',
        nationalId: 'National ID',
        incidentDate: 'Incident date',
        policeReport: 'Report number',
        location: 'Location',
        notes: 'Notes',
        uploadStatus: 'Upload status',
        uploadRef: 'Reference',
        dropFiles: 'Drop files here or click to pick',
        addMore: 'Add more',
        dedupTitle: 'Deduplication',
        dedupClean: 'No duplicates found',
        dedupWarn: 'Possible duplicate detected',
        allowOverride: 'Allow on my responsibility',
        overrideReason: 'Override reason (min 10 chars)',
        confirmQuestion: 'Is this video from the incident on {{date}}?',
        save: 'Save case',
        hint: 'Note: same national ID with different date is allowed.',
        fileKind: 'File kind',
        progress: 'Processing…'
      },
      dedup: {
        exact: 'Exact byte match',
        near: 'High visual similarity',
        logical: 'Same ID + same date',
        returning: 'Prior history'
      },
      backup: {
        title: 'Backup',
        create: 'Create backup',
        verify: 'Verify backup',
        restore: 'Restore',
        path: 'Target path',
        pickPath: 'Pick file',
        integrity: 'File integrity',
        done: 'Completed',
        warning:
          'Restore only restores disk files. To replace the database, close the app and copy vault.db from the archive manually.'
      },
      audit: {
        title: 'Audit Log',
        action: 'Action',
        actor: 'Actor',
        entity: 'Entity',
        when: 'When'
      },
      settings: {
        title: 'Settings',
        language: 'Language',
        theme: 'Theme',
        dark: 'Dark',
        light: 'Light',
        system: 'System',
        storage: 'Storage path',
        maxSize: 'Max file size (MB)',
        lockoutAttempts: 'Lockout attempts',
        lockoutMinutes: 'Lockout minutes',
        idleMinutes: 'Idle lock (minutes)',
        nearDup: 'Near-dup threshold (0-20)',
        users: 'Users',
        addUser: 'Add user',
        role: 'Role',
        active: 'Active',
        changePassword: 'Change password',
        saved: 'Saved'
      },
      command: {
        placeholder: 'Type a command or search…',
        openDashboard: 'Dashboard',
        addCase: 'Add new case',
        openCases: 'Open cases',
        openSearch: 'Advanced search',
        openBackup: 'Backup',
        openSettings: 'Settings',
        lockNow: 'Lock session now',
        switchTheme: 'Switch theme',
        switchLang: 'Switch language'
      }
    }
  }
}

void i18n.use(initReactI18next).init({
  resources,
  lng: localStorage.getItem('vault.lang') ?? 'ar',
  fallbackLng: 'ar',
  interpolation: { escapeValue: false }
})

export function setLanguage(lang: 'ar' | 'en'): void {
  void i18n.changeLanguage(lang)
  localStorage.setItem('vault.lang', lang)
  document.documentElement.lang = lang
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'
}

export default i18n