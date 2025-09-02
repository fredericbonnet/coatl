/**
 * @file coatlUcd.h
 *
 * This file defines Unicode character property accessors.
 *
 * It is automatically generated from the Unicode Character Database (UCD) using
 * the file `coatlUcd.tcl`; Do not modify.
 */

#ifndef _COATL_UCD
#define _COATL_UCD


/*
===========================================================================*//*!
\defgroup ucd Unicode Character Database
\ingroup unicode
\{*//*==========================================================================
*/

/***************************************************************************//*!
 * \name UCD Property Accessors 
 ***************************************************************************\{*/

<%
  //
  // Generate accessor declarations for all known properties.
  //

  for (const [property, info] of Object.entries(properties)) {
    if (["deprecated", "name"].includes(info.type)) continue;

    const Property = capitalize(property);
    const padding = " ".repeat(Math.max(0, 6 - property.length));

    switch (info.type) {
      case "boolean":
%>EXTERN int              Coatl_GetUcdProperty_<%-Property%>(Col_Char c);
<%      
        break;

      case "enum":
%>EXTERN Coatl_Ucd_<%-Property%><%-padding%> Coatl_GetUcdProperty_<%-Property%>(Col_Char c);
<%      
        break;

      case "cp":
%>EXTERN Col_Char         Coatl_GetUcdProperty_<%-Property%>(Col_Char c);
<%      
        break;

      case "numeric":
%>EXTERN const char *     Coatl_GetUcdProperty_<%-Property%>(Col_Char c);
<%      
        break;

      case "string":
%>EXTERN const char *     Coatl_GetUcdProperty_<%-Property%>(Col_Char c);
<%      
        break;

      case "mcp":
%>EXTERN const int *      Coatl_GetUcdProperty_<%-Property%>(Col_Char c,
                            size_t *lengthPtr);
<%      
        break;

      case "enumList": {
        const elementProperty = info.enumType

        const nbValues = properties[elementProperty].values.length;
        const valueType = nbValues < 256 ? "char" : nbValues < 65536 ? "short" : "int";
%>EXTERN const unsigned <%-valueType%> * Coatl_GetUcdProperty_<%-Property%>(
                            Col_Char c,size_t *lengthPtr);
<%      
        break;
      }
    }
  }

  //
  // Generate accessor macros for all known property aliases.
  //

  for (const [property, info] of Object.entries(properties)) {
    if (["deprecated", "name"].includes(info.type)) continue;

    const Property = capitalize(property);
    const PROPERTY = property.toUpperCase();

    const Aliases = []
    for (const alias of propertyAliases[property]) {
      const Alias = capitalize(alias);
      if (alias === property || Alias === Property || Aliases.includes(Alias)) continue;
      Aliases.push(Alias);
      const ALIAS = alias.toUpperCase();
%>
/**
 * Get value of UCD property '**<%-alias%>**' for given codepoint.
 * Alias for property UCD property accessor '**<%-Property%>**'
 *
 * @param c Codepoint to get UCD property value for.
 *<%
      switch (info.type) {
        case "enumList": {
          const ElementProperty = capitalize(info.enumType);
%>
 * @param[out] lengthPtr    Value list length.
 *
 * @return Beginning of value list for UCD property '**<%-property%>**'. 
 *
 * Entries can be safely cast to <Coatl_Ucd_<%-ElementProperty%>>.
<%
          break;
        }

        case "mcp":
%>
 * @param[out] lengthPtr    Value list length.
 *
 * @return Beginning of value list for UCD property '**<%-property%>**'. 
<%
          break;

        default:
%>
 * @return Value of UCD property '**<%-alias%>**'.
<%
      }
%> *
 * @see COATL_UCD_<%-PROPERTY%>
 * @see Coatl_GetUcdProperty_<%-Property%>
 * @see COATL_UCD_<%-ALIAS%>
 */<%
      switch (info.type) {
        case "enumList":
        case "mcp":
%>
#define Coatl_GetUcdProperty_<%-Alias%>(c, lengthPtr) \
    Coatl_GetUcdProperty_<%-Property%>((c), (lengthPtr))
<%
          break;

        default:
%>
#define Coatl_GetUcdProperty_<%-Alias%>(c) \
    Coatl_GetUcdProperty_<%-Property%>(c)
<%
      }
    }
  }
%>
/* End of UCD Property Accessors *//*!\}*/

/* End of Unicode Character Database *//*!\}*/

#endif /* _COATL_UCD */
