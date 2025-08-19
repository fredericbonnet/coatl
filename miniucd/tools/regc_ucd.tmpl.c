header
{/**
 * @file regc_ucd.c
 *
 * This file implements Unicode regexp symbol and class support.
 *
 * This file is included by regc_locale.c.
 *
 * It is automatically generated from the Unicode Character Database (UCD) using
 * the file `coatlUcd.tcl`; Do not modify.
 */

/*
 * Prototypes for functions used only in this file.
 */

/*! \cond IGNORE */}

headerEnd
{/*! \endcond *//* IGNORE */
}

charVar
{/**
 * Codepoints of individual characters for class '**${class}**'.
 *
 * Automatically generated from the UCD.
 *
 * @see ranges_${class}
 */
static const chr chars_${class}[] = {${chars}};
}

nbCharConstant
{/**
 * Number of individual characters for class '**${class}**'.
 *
 * Automatically generated from the UCD.
 *
 * @see chars_${class}
 */
#define NBCHARS_${CLASS}${padding}  ${nbChars}
}

rangeVar
{/**
 * Codepoint ranges of characters for class '**${class}**'.
 *
 * Automatically generated from the UCD.
 *
 * @see chars_${class}
 */
static const chr ranges_${class}[] = {${ranges}};
}

nbRangeConstant
{/**
 * Number of character ranges for class '**${class}**'.
 *
 * Automatically generated from the UCD.
 *
 * @see ranges_${class}
 */
#define NBRANGES_${CLASS}${padding} ${nbRanges}
}

procDecl
{static struct cvec *    GetCvec_${class}(struct vars *v);}


procDef
{/**
 * Build vector of characters and ranges for class '**${class}**'.
 *
 * @return Vector for class '**${class}**'.
 *
 * @see NBCHARS_${CLASS}
 * @see NBRANGES_${CLASS}
 * @see classes
 */
static struct cvec *
GetCvec_${class}(
    struct vars *v) /*!< Context. */
{
    struct cvec *cv;
    const chr *c;

    cv = getcvec(v, NBCHARS_${CLASS}, NBRANGES_${CLASS});
    NOERRN();
#if NBCHARS_${CLASS} > 0
    for (c=chars_${class}; c < chars_${class}+NBCHARS_${CLASS}; c++) {
        addchr(cv, *c);
    }
#endif
#if NBRANGES_${CLASS} > 0
    for (c=ranges_${class}; c < ranges_${class}+NBRANGES_${CLASS}*2; c+=2) {
        addrange(cv, *c, *(c+1));
    }
#endif
    return cv;
}
}

classes
{/**
 * POSIX character classes, for use with the '*[:classname:]*' syntax within
 * bracket expressions.
 *
 * We use the compiled UCD data accordingly to generate character ranges 
 * suitable for the regexp engine.
 *
 * @see http://unicode.org/reports/tr18/
 * @see http://www.regular-expressions.info/posixbrackets.html
 */
typedef struct cvec * (ClassCvecProc) (struct vars *v);
typedef struct ClassInfo {
    const char *name;
     ClassCvecProc *proc;
     ClassCvecProc *procNocase;
} ClassInfo;
static const ClassInfo classes[] = {${classInfos}
    {NULL}
};
}

classInfo 
{
    {"${class}",${padding}  GetCvec_${class},${padding} GetCvec_${classNocase}},}

    
symbols
{
/**
 * POSIX+ASCII symbolic names, for use with the '*[.symbol.]*' syntax within
 * bracket expressions.
 *
 * We use the compiled UCD data accordingly to generate character ranges 
 * suitable for the regexp engine.
 */
typedef struct SymbolInfo {
    const char *const name;
    const celt code;
} SymbolInfo;
static const SymbolInfo symbols[] = {${symbolInfos}
    {NULL}
};
}

symbolInfo 
{
    {"${symbol}",${padding} '$char'},}


footer 
{}
