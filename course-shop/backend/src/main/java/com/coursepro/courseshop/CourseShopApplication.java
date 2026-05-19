package com.coursepro.courseshop;

import com.coursepro.courseshop.config.AdminProperties;
import com.coursepro.courseshop.config.CorsProperties;
import com.coursepro.courseshop.config.DocsProperties;
import com.coursepro.courseshop.config.HelperProperties;
import com.coursepro.courseshop.config.JwksProperties;
import com.coursepro.courseshop.config.StripeProperties;
import com.coursepro.courseshop.config.WalletProperties;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.scheduling.annotation.EnableAsync;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
@EnableAsync
@EnableConfigurationProperties({JwksProperties.class, StripeProperties.class, WalletProperties.class, CorsProperties.class, AdminProperties.class, HelperProperties.class, DocsProperties.class})
public class CourseShopApplication {

    public static void main(String[] args) {
        SpringApplication.run(CourseShopApplication.class, args);
    }
}
