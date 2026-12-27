package koda.helpdesk.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

import koda.helpdesk.common.interceptor.HandlerLoggingInterceptor;
import lombok.RequiredArgsConstructor;

@Configuration
@RequiredArgsConstructor
public class WebMvcConfiguration implements WebMvcConfigurer {
  private final CorsProperties corsProperties;
  private final HandlerLoggingInterceptor handlerLoggingInterceptor;

  /** Used by the security filter chain, so that its 401 and 403 responses carry the CORS headers too. */
  @Bean
  public CorsConfigurationSource corsConfigurationSource() {
    CorsConfiguration cors = new CorsConfiguration();
    cors.setAllowedOrigins(corsProperties.allowedOrigins());
    cors.setAllowedMethods(corsProperties.allowedMethods());
    cors.setAllowedHeaders(corsProperties.allowedHeaders());
    cors.setExposedHeaders(corsProperties.exposedHeaders());
    cors.setAllowCredentials(corsProperties.allowCredentials());
    cors.setMaxAge(corsProperties.maxAgeSeconds());

    UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
    source.registerCorsConfiguration("/api/**", cors);
    return source;
  }

  @Override
  public void addInterceptors(InterceptorRegistry registry) {
    registry.addInterceptor(handlerLoggingInterceptor).addPathPatterns("/api/**");
  }

}
