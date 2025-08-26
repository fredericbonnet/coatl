import ejs from "ejs";

export const header = ejs.compile(`/**
 * @file coatlUcd.c
 *
 * This file implements Unicode character property data and accessors.
 *
 * It is automatically generated from the Unicode Character Database (UCD) using
 * the file \`coatlUcd.tcl\`; Do not modify.
 */

#include "../include/coatl.h"

#include <limits.h>

/*
 * Prototypes for functions used only in this file.
 */

/*! \\cond IGNORE */
static int              GetRange(Col_Char c, const Col_Char *ranges,
                            int nbRanges);
/*! \\endcond *//* IGNORE */
`);

export const ucdCompiledDataGroupBegin = ejs.compile(`
/*
===========================================================================*//*!
\\defgroup ucd Unicode Character Database
\\ingroup unicode
\\{*//*==========================================================================
*/

/*
===========================================================================*//*!
\\internal \\defgroup ucd_data Compiled UCD Data

Statically compiled Unicode Character Database (UCD).

The Unicode Character Database (UCD) defines a set of properties for every known
codepoint in the standard. This represents a huge quantity of raw data for over
one million codepoints. Storing this data as flat C arrays of high level
structures is not realistic, as it would inflate the size of the compiled binary
by tens of megabytes and would overburden the client processes' memory.

To solve this problem we compile the UCD in the most compact way possible using
a combination of techniques:

- Don't store flat arrays of values, but contiguous ranges of values that are
  binary-searched during lookup; as neighboring codepoints in the UCD often
  share the same properties, this technique is very efficient.
- Use enums for all enumerated properties to minimize storage (values fit a
  single byte in most cases).
- Boolean properties need only the first value since consecutive ranges have
  alternate values.
- Use atom tables for strings and complex datatypes to reuse storage.

That way, all but the name properties are statically defined in the library
without too much overhead. By comparison the uncompressed textual version of the
UCD weighs around 15MB, and the grouped XML version around 40MB.
\\{*//*==========================================================================
*/

/** @beginprivate @cond PRIVATE */
`);

export const rangeVar = ejs.compile(`/**
 * Codepoint ranges of values for UCD property '**<%-property%>**'.
 *
 * Automatically generated from the UCD.
 *
 * @see ucdValues_<%-property%>
 * @see COATL_UCD_<%-PROPERTY%>
 */
static const Col_Char ucdRanges_<%-property%>[] = {<%-ranges%>};
`);

export const rangeBooleanVar = ejs.compile(`/**
 * Codepoint ranges of values for UCD property '**<%-property%>**'.
 *
 * Automatically generated from the UCD.
 *
 * @see UCD_VALUE_0_<%-PROPERTY%>
 * @see COATL_UCD_<%-PROPERTY%>
 */
static const Col_Char ucdRanges_<%-property%>[] = {<%-ranges%>};
`);

export const nbRangeConstant = ejs.compile(`/**
 * Number of ranges of values for UCD property '**<%-property%>**'.
 *
 * Automatically generated from the UCD.
 *
 * @see ucdRanges_<%-property%>
 * @see COATL_UCD_<%-PROPERTY%>
 */
#define UCD_NBRANGES_<%-PROPERTY%><%-padding%> <%-nbRanges%>
`);

export const valueBooleanVar = ejs.compile(`/**
 * Value of first range for UCD property '**<%-property%>**'.
 *
 * This property is boolean, so storing the first value is sufficient as
 * consecutive ranges have alternating values.
 *
 * Automatically generated from the UCD.
 *
 * @see ucdRanges_<%-property%>
 * @see COATL_UCD_<%-PROPERTY%>
 */
#define UCD_VALUE_0_<%-PROPERTY%><%-padding%>  <%-value0%>
`);

export const valueCpVar = ejs.compile(`/**
 * Per-range values for UCD property '**<%-property%>**'.
 *
 * This property is single-codepoint, stored as offsets from the codepoint
 * value so as to build large ranges of identical values.
 *
 * Automatically generated from the UCD.
 *
 * @see ucdRanges_<%-property%>
 * @see COATL_UCD_<%-PROPERTY%>
 */
static const Col_Char ucdValues_<%-property%>[] = {<%-values%>};
`);

export const valueEnumVar = ejs.compile(`/**
 * Per-range values for UCD property '**<%-property%>**'.
 *
 * Automatically generated from the UCD.
 *
 * @see ucdRanges_<%-property%>
 * @see COATL_UCD_<%-PROPERTY%>
 * @see Coatl_Ucd_<%-Property%>
 */
static const Coatl_Ucd_<%-Property%> ucdValues_<%-property%>[] = {<%-values%>};
`);

export const enumValue = ejs.compile(`COATL_UCD_<%-PROPERTY%>_<%-VALUE%>`);

export const valueAtomVar = ejs.compile(`/**
 * Per-range atom indices for UCD property '**<%-property%>**'.
 *
 * This array stores the index of the value in the atom array for each range. 
 * Atoms are stored in the separate array #ucdAtoms_<%-property%>.
 *
 * Automatically generated from the UCD.
 *
 * @see ucdRanges_<%-property%>
 * @see ucdAtoms_<%-property%>
 * @see COATL_UCD_<%-PROPERTY%>
 */
static const unsigned <%-valueType%> ucdValues_<%-property%>[] = {<%-values%>};
`);

export const atomVar = ejs.compile(`/**
 * Atoms for UCD property '**<%-property%>**'.
 *
 * Automatically generated from the UCD.
 *
 * @see ucdValues_<%-property%>
 * @see COATL_UCD_<%-PROPERTY%>
 */
static const <%-atomType%> ucdAtoms_<%-property%>[] = {<%-atoms%>};
`);

export const atomEnumVar = ejs.compile(`/**
 * Atoms for UCD property '**<%-property%>**'.
 *
 * Automatically generated from the UCD.
 *
 * @see ucdValues_<%-property%>
 * @see COATL_UCD_<%-PROPERTY%>
 * @see Coatl_Ucd_<%-ElementProperty%>
 */
static const unsigned <%-valueType%> ucdAtoms_<%-property%>[] = {<%-atoms%>};
`);

export const atomEnumValue = ejs.compile(
  `COATL_UCD_<%-ELEMENT_PROPERTY%>_<%-ENUM_VALUE%>`
);

export const ucdCompiledDataGroupEnd = ejs.compile(`/** @endcond @endprivate */

/* End of Compiled UCD Data *//*!\\}*/
`);

export const ucdPropertyAccessorsGroupBegin = ejs.compile(`
/*******************************************************************************
 * UCD Property Accessors
 ******************************************************************************/

/** @beginprivate @cond PRIVATE */

/**
 * Get the range index containing the given codepoint.
 *
 * @return Range index.*/
static int
GetRange(
    Col_Char c,             /*!< Codepoint to lookup. */
    const Col_Char *ranges, /*!< Array of ranges boundaries. First one is
                                 omitted (first codepoint is always zero). */
    int nbRanges)           /*!< Number of ranges. */
{
    int min, max;
    if (c < ranges[0] || nbRanges < 2) return 0;
    if (c >= ranges[nbRanges-2]) return nbRanges-1;
    for (min=1, max=nbRanges-1; max-min > 1;) {
        int mid = min+((max-min)>>1);
        if (c < ranges[mid-1]) max = mid;
        else min = mid;
    }
    return min;
}

/** @endcond @endprivate */
`);

export const propertyAccessor_boolean = ejs.compile(`/**
 * Get value of UCD property '**<%-property%>**' for given codepoint.
 *
 * @return Value of UCD property '**<%-property%>**'.
 *
 * @see COATL_UCD_<%-PROPERTY%>
 */
int
Coatl_GetUcdProperty_<%-Property%>(
    Col_Char c) /*!< Codepoint to get UCD property value for. */
{
    return (GetRange(c, ucdRanges_<%-property%>, UCD_NBRANGES_<%-PROPERTY%>)%2)
        ? !UCD_VALUE_0_<%-PROPERTY%>
        : UCD_VALUE_0_<%-PROPERTY%>;
}
`);

export const propertyAccessor_enum = ejs.compile(`/**
 * Get value of UCD property '**<%-property%>**' for given codepoint.
 *
 * @return Value of UCD property '**<%-property%>**'.
 *
 * @see COATL_UCD_<%-PROPERTY%>
 * @see Coatl_Ucd_<%-Property%>
 */
Coatl_Ucd_<%-Property%>
Coatl_GetUcdProperty_<%-Property%>(
    Col_Char c) /*!< Codepoint to get UCD property value for. */
{
    return ucdValues_<%-property%>[GetRange(c, ucdRanges_<%-property%>, UCD_NBRANGES_<%-PROPERTY%>)];
}
`);

export const propertyAccessor_cp = ejs.compile(`/**
 * Get value of UCD property '**<%-property%>**' for given codepoint.
 *
 * @return Value of UCD property '**<%-property%>**'.
 *
 * @see COATL_UCD_<%-PROPERTY%>
 */
Col_Char
Coatl_GetUcdProperty_<%-Property%>(
    Col_Char c) /*!< Codepoint to get UCD property value for. */
{
    return c+ucdValues_<%-property%>[GetRange(c, ucdRanges_<%-property%>, UCD_NBRANGES_<%-PROPERTY%>)];
}
`);

export const propertyAccessor_numeric = ejs.compile(`/**
 * Get value of UCD property '**<%-property%>**' for given codepoint.
 *
 * @return Value of UCD property '**<%-property%>**'.
 *
 * @see COATL_UCD_<%-PROPERTY%>
 */
const char *
Coatl_GetUcdProperty_<%-Property%>(
    Col_Char c) /*!< Codepoint to get UCD property value for. */
{
    return ucdAtoms_<%-property%>[ucdValues_<%-property%>[GetRange(c, ucdRanges_<%-property%>, UCD_NBRANGES_<%-PROPERTY%>)]];
}
`);

export const propertyAccessor_string = ejs.compile(`/**
 * Get value of UCD property '**<%-property%>**' for given codepoint.
 *
 * @return Value of UCD property '**<%-property%>**'.
 *
 * @see COATL_UCD_<%-PROPERTY%>
 */
const char *
Coatl_GetUcdProperty_<%-Property%>(
    Col_Char c) /*!< Codepoint to get UCD property value for. */
{
    return ucdAtoms_<%-property%>[ucdValues_<%-property%>[GetRange(c, ucdRanges_<%-property%>, UCD_NBRANGES_<%-PROPERTY%>)]];
}
`);

export const propertyAccessor_mcp = ejs.compile(`/**
 * Get value of UCD property '**<%-property%>**' for given codepoint.
 *
 * @return Beginning of value list for UCD property '**<%-property%>**'.
 *
 * If list length is 1, the first entry gives the offset from the input
 * codepoint to get the actual single-value codepoint. Else, list entries give
 * codepoint values that can be safely cast to Col_Char.
 *
 * @see COATL_UCD_<%-PROPERTY%>
 */
const int *
Coatl_GetUcdProperty_<%-Property%>(
    Col_Char c, /*!< Codepoint to get UCD property value for. */

    /*! [out] Value list length. */
    size_t *lengthPtr)
{
    const int *first = ucdAtoms_<%-property%> + ucdValues_<%-property%>[GetRange(c, ucdRanges_<%-property%>, UCD_NBRANGES_<%-PROPERTY%>)],
        *last = first;
    while (*last != 0) last++;
    *lengthPtr = last-first;
    return first;
}
`);

export const propertyAccessor_enumList = ejs.compile(`/**
 * Get value of UCD property '**<%-property%>**' for given codepoint.
 *
 * @return Beginning of value list for UCD property '**<%-property%>**'.
 *
 * Entries can be safely cast to #Coatl_Ucd_<%-ElementProperty%>.
 *
 * @see COATL_UCD_<%-PROPERTY%>
 * @see Coatl_Ucd_<%-ElementProperty%>
 */
const unsigned <%-valueType%> *
Coatl_GetUcdProperty_<%-Property%>(
    Col_Char c, /*!< Codepoint to get UCD property value for. */

    /*! [out] Value list length. */
    size_t *lengthPtr)
{
    const unsigned <%-valueType%>
        *first = ucdAtoms_<%-property%> + ucdValues_<%-property%>[GetRange(c, ucdRanges_<%-property%>, UCD_NBRANGES_<%-PROPERTY%>)],
        *last = first;
    while (*last != 0) last++;
    *lengthPtr = last-first;
    return first;
}
`);

export const ucdPropertyAccessorsGroupEnd =
  ejs.compile(`/* End of UCD Property Accessors */

/* End of Unicode Character Database *//*!\\}*/`);

export const footer = ejs.compile(``);
