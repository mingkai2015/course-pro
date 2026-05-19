package com.coursepro.courseshop.security;

import com.coursepro.courseshop.enums.ErrorCode;
import com.coursepro.courseshop.exception.BusinessException;
import org.springframework.security.core.Authentication;

public final class SecurityUtils {

    private SecurityUtils() {
    }

    public static long requireUserId(Authentication authentication) {
        if (authentication == null || !(authentication.getPrincipal() instanceof CourseShopJwtPrincipal p)) {
            throw new BusinessException(ErrorCode.AUTH_TOKEN_INVALID);
        }
        return p.getUserId();
    }
}
