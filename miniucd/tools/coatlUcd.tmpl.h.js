import ejs from "ejs";

export const header = ejs.compile(`/**
 * @file coatlUcd.h
 *
 * This file defines Unicode character property accessors.
 *
 * It is automatically generated from the Unicode Character Database (UCD) using
 * the file \`coatlUcd.tcl\`; Do not modify.
 */

#ifndef _COATL_UCD
#define _COATL_UCD
`);

export const footer = ejs.compile(`
#endif /* _COATL_UCD */`);

export const ucdPropertyAccessorsGroupBegin = ejs.compile(`
/*
===========================================================================*//*!
\\defgroup ucd Unicode Character Database
\\ingroup unicode
\\{*//*==========================================================================
*/

/***************************************************************************//*!
 * \\name UCD Property Accessors 
 ***************************************************************************\\{*/
`);

export const propertyAccessor_boolean = ejs.compile(
  `EXTERN int              Coatl_GetUcdProperty_<%-Property%>(Col_Char c);`
);

export const propertyAccessor_enum = ejs.compile(
  `EXTERN Coatl_Ucd_<%-Property%><%-padding%> Coatl_GetUcdProperty_<%-Property%>(Col_Char c);`
);

export const propertyAccessor_cp = ejs.compile(
  `EXTERN Col_Char         Coatl_GetUcdProperty_<%-Property%>(Col_Char c);`
);

export const propertyAccessor_numeric = ejs.compile(
  `EXTERN const char *     Coatl_GetUcdProperty_<%-Property%>(Col_Char c);`
);

export const propertyAccessor_string = ejs.compile(
  `EXTERN const char *     Coatl_GetUcdProperty_<%-Property%>(Col_Char c);`
);

export const propertyAccessor_mcp =
  ejs.compile(`EXTERN const int *      Coatl_GetUcdProperty_<%-Property%>(Col_Char c,
                            size_t *lengthPtr);`);

export const propertyAccessor_enumList =
  ejs.compile(`EXTERN const unsigned <%-valueType%> * Coatl_GetUcdProperty_<%-Property%>(
                            Col_Char c,size_t *lengthPtr);`);

export const propertyAccessorAlias = ejs.compile(`
/**
 * Get value of UCD property '**<%-alias%>**' for given codepoint.
 * Alias for property UCD property accessor '**<%-Property%>**'
 *
 * @param c Codepoint to get UCD property value for.
 *
 * @return Value of UCD property '**<%-alias%>**'.
 *
 * @see COATL_UCD_<%-PROPERTY%>
 * @see Coatl_GetUcdProperty_<%-Property%>
 * @see COATL_UCD_<%-ALIAS%>
 */
#define Coatl_GetUcdProperty_<%-Alias%>(c) \\
    Coatl_GetUcdProperty_<%-Property%>(c)`);

export const propertyAccessorAliasList = ejs.compile(`
/**
 * Get value of UCD property '**<%-alias%>**' for given codepoint.
 * Alias for property UCD property accessor '**<%-Property%>**'
 *
 * @param c Codepoint to get UCD property value for.
 *
 * @param[out] lengthPtr    Value list length.
 *
 * @return Beginning of value list for UCD property '**<%-property%>**'. 
 *
 * @see COATL_UCD_<%-PROPERTY%>
 * @see Coatl_GetUcdProperty_<%-Property%>
 * @see COATL_UCD_<%-ALIAS%>
 */
#define Coatl_GetUcdProperty_<%-Alias%>(c, lengthPtr) \\
    Coatl_GetUcdProperty_<%-Property%>((c), (lengthPtr))`);

export const propertyAccessorAliasEnumList = ejs.compile(`
/**
 * Get value of UCD property '**<%-alias%>**' for given codepoint.
 * Alias for property UCD property accessor '**<%-Property%>**'
 *
 * @param c Codepoint to get UCD property value for.
 *
 * @param[out] lengthPtr    Value list length.
 *
 * @return Beginning of value list for UCD property '**<%-property%>**'. 
 *
 * Entries can be safely cast to <Coatl_Ucd_<%-ElementProperty%>>.
 *
 * @see COATL_UCD_<%-PROPERTY%>
 * @see Coatl_GetUcdProperty_<%-Property%>
 * @see COATL_UCD_<%-ALIAS%>
 */
#define Coatl_GetUcdProperty_<%-Alias%>(c, lengthPtr) \\
    Coatl_GetUcdProperty_<%-Property%>((c), (lengthPtr))`);

export const ucdPropertyAccessorsGroupEnd = ejs.compile(`
/* End of UCD Property Accessors *//*!\\}*/

/* End of Unicode Character Database *//*!\\}*/`);
