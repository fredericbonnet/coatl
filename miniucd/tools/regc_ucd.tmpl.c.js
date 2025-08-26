import ejs from "ejs";

export const header = ejs.compile(`/**
 * @file regc_ucd.c
 *
 * This file implements Unicode regexp symbol and class support.
 *
 * This file is included by regc_locale.c.
 *
 * It is automatically generated from the Unicode Character Database (UCD) using
 * the file \`coatlUcd.tcl\`; Do not modify.
 */

/*
 * Prototypes for functions used only in this file.
 */

/*! \\cond IGNORE */`);

export const headerEnd = ejs.compile(`/*! \\endcond *//* IGNORE */
`);

export const charVar = ejs.compile(`/**
 * Codepoints of individual characters for class '**<%-className%>**'.
 *
 * Automatically generated from the UCD.
 *
 * @see ranges_<%-className%>
 */
static const chr chars_<%-className%>[] = {<%-chars%>};
`);

export const nbCharConstant = ejs.compile(`/**
 * Number of individual characters for class '**<%-className%>**'.
 *
 * Automatically generated from the UCD.
 *
 * @see chars_<%-className%>
 */
#define NBCHARS_<%-CLASS%><%-padding%>  <%-nbChars%>
`);

export const rangeVar = ejs.compile(`/**
 * Codepoint ranges of characters for class '**<%-className%>**'.
 *
 * Automatically generated from the UCD.
 *
 * @see chars_<%-className%>
 */
static const chr ranges_<%-className%>[] = {<%-ranges%>};
`);

export const nbRangeConstant = ejs.compile(`/**
 * Number of character ranges for class '**<%-className%>**'.
 *
 * Automatically generated from the UCD.
 *
 * @see ranges_<%-className%>
 */
#define NBRANGES_<%-CLASS%><%-padding%> <%-nbRanges%>
`);

export const procDecl = ejs.compile(
  `static struct cvec *    GetCvec_<%-className%>(struct vars *v);`
);

export const procDef = ejs.compile(`/**
 * Build vector of characters and ranges for class '**<%-className%>**'.
 *
 * @return Vector for class '**<%-className%>**'.
 *
 * @see NBCHARS_<%-CLASS%>
 * @see NBRANGES_<%-CLASS%>
 * @see classes
 */
static struct cvec *
GetCvec_<%-className%>(
    struct vars *v) /*!< Context. */
{
    struct cvec *cv;
    const chr *c;

    cv = getcvec(v, NBCHARS_<%-CLASS%>, NBRANGES_<%-CLASS%>);
    NOERRN();
#if NBCHARS_<%-CLASS%> > 0
    for (c=chars_<%-className%>; c < chars_<%-className%>+NBCHARS_<%-CLASS%>; c++) {
        addchr(cv, *c);
    }
#endif
#if NBRANGES_<%-CLASS%> > 0
    for (c=ranges_<%-className%>; c < ranges_<%-className%>+NBRANGES_<%-CLASS%>*2; c+=2) {
        addrange(cv, *c, *(c+1));
    }
#endif
    return cv;
}
`);

export const classes = ejs.compile(`/**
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
static const ClassInfo classes[] = {<%-classInfos%>
    {NULL}
};
`);

export const classInfo = ejs.compile(`
    {"<%-className%>",<%-padding%>  GetCvec_<%-className%>,<%-padding%> GetCvec_<%-classNocase%>},`);

export const symbols = ejs.compile(`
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
static const SymbolInfo symbols[] = {<%-symbolInfos%>
    {NULL}
};
`);

export const symbolInfo = ejs.compile(`
    {"<%-symbol%>",<%-padding%> '<%-char%>'},`);

export const footer = ejs.compile(``);
